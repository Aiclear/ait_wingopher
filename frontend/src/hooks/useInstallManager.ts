import { useState, useEffect, useMemo, useCallback } from 'react';
import { GetApps, InstallApps, UninstallApp, IsAdmin, CheckWinget, CheckInstalled, GetInstalledApps, GetAppsWithUpdates, UpgradeApp } from "../../wailsjs/go/app/App";
import { EventsOn } from "../../wailsjs/runtime/runtime";
import { AppData, InstallStatus, AppVersion, ConflictCheckResult } from '../types';

interface VersionCache {
    [appId: string]: {
        versions: AppVersion[];
        timestamp: number;
    };
}

const VERSION_CACHE_TTL = 5 * 60 * 1000;

declare global {
    interface Window {
        go?: {
            app?: {
                App?: {
                    GetAppVersions?: (id: string) => Promise<AppVersion[]>;
                    GetInstalledVersion?: (id: string) => Promise<string>;
                    InstallAppWithVersion?: (id: string, version: string) => Promise<void>;
                    CheckConflicts?: (id: string) => Promise<ConflictCheckResult>;
                };
            };
        };
    }
}

export function useInstallManager() {
    const [apps, setApps] = useState<AppData[]>([]);
    const [selectedApps, setSelectedApps] = useState<Set<string>>(new Set());
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [statuses, setStatuses] = useState<Record<string, InstallStatus>>({});
    const [isAdmin, setIsAdmin] = useState(true);
    const [hasWinget, setHasWinget] = useState(true);
    const [installedApps, setInstalledApps] = useState<Set<string>>(new Set());
    const [appsWithUpdates, setAppsWithUpdates] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    
    const [versionCache, setVersionCache] = useState<VersionCache>({});
    const [loadingVersions, setLoadingVersions] = useState<Set<string>>(new Set());

    const refreshInstalled = useCallback(async () => {
        const [installed, updates] = await Promise.all([
            GetInstalledApps(),
            GetAppsWithUpdates()
        ]);
        setInstalledApps(new Set(installed));
        setAppsWithUpdates(new Set(updates));
    }, []);

    useEffect(() => {
        const init = async () => {
            setIsLoading(true);
            const admin = await IsAdmin();
            setIsAdmin(admin);
            const winget = await CheckWinget();
            setHasWinget(winget);
            const data = await GetApps();
            setApps(data);
            await refreshInstalled();
            setIsLoading(false);
        };

        init();

        const statusOff = EventsOn("install_status", (status: InstallStatus) => {
            setStatuses(prev => ({ ...prev, [status.id]: status }));
            
            if (status.status === 'completed') {
                if (status.message === 'Done') {
                    setInstalledApps(prev => new Set(prev).add(status.id));
                } else if (status.message === 'Uninstalled') {
                    setInstalledApps(prev => {
                        const next = new Set(prev);
                        next.delete(status.id);
                        return next;
                    });
                } else if (status.message === 'Updated') {
                    setAppsWithUpdates(prev => {
                        const next = new Set(prev);
                        next.delete(status.id);
                        return next;
                    });
                }

                setTimeout(() => {
                    CheckInstalled(status.id).then(isInstalled => {
                        setInstalledApps(prev => {
                            const next = new Set(prev);
                            if (isInstalled) next.add(status.id);
                            else next.delete(status.id);
                            return next;
                        });
                    });
                    GetAppsWithUpdates().then(updates => {
                        setAppsWithUpdates(new Set(updates));
                    });
                }, 3000);
            }
        });

        const finishedOff = EventsOn("all_installations_finished", () => {
            refreshInstalled();
        });

        return () => {
            statusOff();
            finishedOff();
        };
    }, [refreshInstalled]);

    const categories = useMemo(() => {
        return ['All', ...Array.from(new Set(apps.map(a => a.category))).sort()];
    }, [apps]);

    const filteredApps = useMemo(() => {
        return apps.filter(app => {
            const matchesSearch = app.content.toLowerCase().includes(search.toLowerCase()) ||
                app.description.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = selectedCategory === 'All' || app.category === selectedCategory;
            return matchesSearch && matchesCategory;
        }).sort((a, b) => a.content.localeCompare(b.content));
    }, [apps, search, selectedCategory]);

    const toggleApp = useCallback((id: string) => {
        setSelectedApps(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const installWithVersion = useCallback(async (appId: string, version?: string) => {
        const backendMethod = window.go?.app?.App?.InstallAppWithVersion;
        
        if (backendMethod && version && version !== 'latest') {
            await backendMethod(appId, version);
        } else {
            InstallApps([appId]);
        }
    }, []);

    const install = useCallback((appIds?: string[], version?: string) => {
        const ids = appIds || Array.from(selectedApps);
        
        if (version && version !== 'latest' && ids.length === 1) {
            installWithVersion(ids[0], version);
        } else {
            InstallApps(ids);
        }
    }, [selectedApps, installWithVersion]);

    const uninstall = useCallback((id: string) => {
        UninstallApp(id);
    }, []);

    const upgrade = useCallback((id: string) => {
        UpgradeApp(id);
    }, []);

    const selectAll = useCallback(() => {
        const allIds = filteredApps.map(app => app.id);
        setSelectedApps(new Set(allIds));
    }, [filteredApps]);

    const clearSelection = useCallback(() => {
        setSelectedApps(new Set());
    }, []);

    const getAppById = useCallback((id: string): AppData | undefined => {
        return apps.find(app => app.id === id);
    }, [apps]);

    const getAppVersions = useCallback(async (appId: string): Promise<AppVersion[]> => {
        const app = getAppById(appId);
        if (!app || !app.winget || app.winget === 'na') {
            return [];
        }

        const cached = versionCache[appId];
        if (cached && Date.now() - cached.timestamp < VERSION_CACHE_TTL) {
            return cached.versions;
        }

        setLoadingVersions(prev => new Set(prev).add(appId));

        try {
            const backendMethod = window.go?.app?.App?.GetAppVersions;
            let versions: AppVersion[];

            if (backendMethod) {
                versions = await backendMethod(appId);
            } else {
                versions = [
                    { version: 'latest', isLatest: true, source: 'winget' }
                ];
            }
            
            setVersionCache(prev => ({
                ...prev,
                [appId]: {
                    versions,
                    timestamp: Date.now()
                }
            }));

            return versions;
        } catch (error) {
            console.error('Failed to fetch versions:', error);
            return [{ version: 'latest', isLatest: true, source: 'winget' }];
        } finally {
            setLoadingVersions(prev => {
                const next = new Set(prev);
                next.delete(appId);
                return next;
            });
        }
    }, [versionCache, getAppById]);

    const checkConflicts = useCallback(async (appId: string): Promise<ConflictCheckResult> => {
        const app = getAppById(appId);
        if (!app) {
            return {
                hasConflict: false,
                conflictType: 'none',
                message: ''
            };
        }

        const isInstalled = installedApps.has(appId);
        
        if (!isInstalled) {
            return {
                hasConflict: false,
                conflictType: 'none',
                message: ''
            };
        }

        const backendMethod = window.go?.app?.App?.CheckConflicts;
        
        if (backendMethod) {
            try {
                return await backendMethod(appId);
            } catch (error) {
                console.error('Failed to check conflicts:', error);
            }
        }

        if (appsWithUpdates.has(appId)) {
            return {
                hasConflict: true,
                conflictType: 'version_mismatch',
                message: 'An update is available for this application. You can update to the latest version.',
                availableVersion: 'latest'
            };
        }

        return {
            hasConflict: true,
            conflictType: 'version_mismatch',
            message: 'This application is already installed. Installing again may update or overwrite the current installation.',
            conflictingApps: [app.content]
        };
    }, [getAppById, installedApps, appsWithUpdates]);

    const isLoadingVersionsForApp = useCallback((appId: string): boolean => {
        return loadingVersions.has(appId);
    }, [loadingVersions]);

    return {
        apps,
        filteredApps,
        selectedApps,
        categories,
        search,
        setSearch,
        selectedCategory,
        setSelectedCategory,
        statuses,
        isAdmin,
        hasWinget,
        installedApps,
        appsWithUpdates,
        toggleApp,
        install,
        installWithVersion,
        uninstall,
        upgrade,
        selectAll,
        clearSelection,
        refreshInstalled,
        isLoading,
        getAppById,
        getAppVersions,
        checkConflicts,
        isLoadingVersionsForApp
    };
}
