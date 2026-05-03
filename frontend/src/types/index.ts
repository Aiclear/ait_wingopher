export interface AppData {
    id: string;
    category: string;
    content: string;
    description: string;
    winget: string;
    link: string;
    is_system_app?: boolean;
}

export interface InstallStatus {
    id: string;
    status: string;
    message: string;
    logs: string;
}

export interface FavoriteFolder {
    id: string;
    name: string;
    parent_id: string;
    order: number;
    description: string;
    created_at: number;
    updated_at: number;
}

export interface FavoriteItem {
    id: string;
    folder_id: string;
    app_id: string;
    install_dir: string;
    custom_args: string;
    order: number;
    include_in_batch: boolean;
}

export interface FavoriteWithItems {
    folder: FavoriteFolder;
    items: FavoriteItem[];
}

export interface InstallWithOptions {
    app_id: string;
    install_dir: string;
    custom_args: string;
}

export interface FavoriteItemWithApp extends FavoriteItem {
    app?: AppData;
}

export interface FavoriteWithItemsAndApps {
    folder: FavoriteFolder;
    items: FavoriteItemWithApp[];
    children: FavoriteWithItemsAndApps[];
    depth: number;
}
