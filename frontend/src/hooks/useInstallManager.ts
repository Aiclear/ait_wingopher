import { useState, useEffect, useMemo, useCallback } from 'react';
import { GetApps, InstallApps, UninstallApp, IsAdmin, CheckWinget, CheckInstalled, GetInstalledApps, GetAppsWithUpdates, UpgradeApp, GetSources, SaveSources, GetSystemSources, AddSystemSource, RemoveSystemSource, UpdateSystemSource, GetAppsBySource } from "../../wailsjs/go/app/App";
import { EventsOn } from "../../wailsjs/runtime/runtime";
import { AppData, InstallStatus, Source } from '../types';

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
    
    const [sources, setSources] = useState<Source[]>([]);
    const [selectedSource, setSelectedSource] = useState<string>('All');
    const [systemSources, setSystemSources] = useState<Source[]>([]);
    const [isSourcesLoading, setIsSourcesLoading] = useState(false);

    const refreshInstalled = useCallback(async () => {
        const [installed, updates] = await Promise.all([
            GetInstalledApps(),
            GetAppsWithUpdates()
        ]);
        setInstalledApps(new Set(installed));
        setAppsWithUpdates(new Set(updates));
    }, []);

    const loadSources = useCallback(async () => {
        setIsSourcesLoading(true);
        try {
            const [savedSources, sysSources] = await Promise.all([
                GetSources(),
                GetSystemSources()
            ]);
            setSources(savedSources as Source[]);
            setSystemSources(sysSources as Source[]);
        } catch (error) {
            console.error('Failed to load sources:', error);
        } finally {
            setIsSourcesLoading(false);
        }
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
            await loadSources();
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
    }, [refreshInstalled, loadSources]);

    const enabledSourceIDs = useMemo(() => {
        return sources.filter(s => s.enabled).map(s => s.id);
    }, [sources]);

    const availableSources = useMemo(() => {
        const sourceSet = new Set<string>();
        apps.forEach(app => {
            if (app.source) {
                sourceSet.add(app.source);
            }
        });
        return ['All', ...Array.from(sourceSet).sort()];
    }, [apps]);

    const categories = useMemo(() => {
        return ['All', ...Array.from(new Set(apps.map(a => a.category))).sort()];
    }, [apps]);

    const filteredApps = useMemo(() => {
        return apps.filter(app => {
            const matchesSearch = app.content.toLowerCase().includes(search.toLowerCase()) ||
                app.description.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = selectedCategory === 'All' || app.category === selectedCategory;
            const matchesSource = selectedSource === 'All' || app.source === selectedSource;
            const matchesEnabledSource = enabledSourceIDs.length === 0 || 
                (app.source && enabledSourceIDs.includes(app.source));
            
            return matchesSearch && matchesCategory && matchesSource && matchesEnabledSource;
        }).sort((a, b) => a.content.localeCompare(b.content));
    }, [apps, search, selectedCategory, selectedSource, enabledSourceIDs]);

    const toggleApp = useCallback((id: string) => {
        setSelectedApps(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const install = useCallback(() => {
        InstallApps(Array.from(selectedApps));
    }, [selectedApps]);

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

    const toggleSource = useCallback((sourceId: string) => {
        setSources(prev => {
            const updated = prev.map(s => 
                s.id === sourceId ? { ...s, enabled: !s.enabled } : s
            );
            SaveSources(updated as any);
            return updated;
        });
    }, []);

    const addSource = useCallback(async (name: string, url: string, sourceType: string) => {
        const success = await AddSystemSource(name, url, sourceType);
        if (success) {
            await loadSources();
        }
        return success;
    }, [loadSources]);

    const removeSource = useCallback(async (name: string) => {
        const success = await RemoveSystemSource(name);
        if (success) {
            await loadSources();
        }
        return success;
    }, [loadSources]);

    const refreshSystemSource = useCallback(async (name: string) => {
        return await UpdateSystemSource(name);
    }, []);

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
        uninstall,
        upgrade,
        selectAll,
        clearSelection,
        refreshInstalled,
        isLoading,
        sources,
        systemSources,
        selectedSource,
        setSelectedSource,
        availableSources,
        toggleSource,
        addSource,
        removeSource,
        refreshSystemSource,
        loadSources,
        isSourcesLoading
    };
}
