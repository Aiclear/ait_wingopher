export interface AppData {
    id: string;
    category: string;
    choco: string;
    content: string;
    description: string;
    winget: string;
    link: string;
    foss: boolean;
    is_system_app?: boolean;
}

export interface InstallStatus {
    id: string;
    status: string;
    message: string;
    logs: string;
}

export interface AppVersion {
    version: string;
    isLatest?: boolean;
    source?: string;
}

export interface AppDetail {
    app: AppData;
    versions: AppVersion[];
    installedVersion?: string;
    isInstalled: boolean;
    hasUpdate: boolean;
    dependencies?: string[];
    conflicts?: string[];
}

export interface InstallOption {
    appId: string;
    version?: string;
}

export interface ConflictCheckResult {
    hasConflict: boolean;
    conflictType: 'dependency' | 'version_mismatch' | 'none';
    message: string;
    conflictingApps?: string[];
    installedVersion?: string;
    availableVersion?: string;
}
