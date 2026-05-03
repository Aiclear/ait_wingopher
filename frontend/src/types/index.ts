export type SourceType = 'winget' | 'msstore' | 'custom';

export interface Source {
    id: string;
    name: string;
    type: SourceType;
    url: string;
    enabled: boolean;
    is_built_in: boolean;
    description: string;
}

export interface AppData {
    id: string;
    category: string;
    content: string;
    description: string;
    winget: string;
    link: string;
    is_system_app?: boolean;
    source?: string;
    source_name?: string;
}

export interface InstallStatus {
    id: string;
    status: string;
    message: string;
    logs: string;
}
