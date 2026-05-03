import React, { useState } from 'react';
import { FavoriteWithItemsAndApps } from '../types';

interface FavoritesSidebarProps {
    favorites: FavoriteWithItemsAndApps[];
    selectedFolder: string | null;
    onSelectFolder: (folderId: string | null) => void;
    onCreateFolder: (parentId: string) => void;
    onEditFolder: (folderId: string) => void;
    onDeleteFolder: (folderId: string) => void;
    onInstallFolder: (folderId: string) => void;
    isCollapsed: boolean;
}

const FOLDER_ICONS: Record<string, string> = {
    '工作常用': '💼',
    '个人娱乐': '🎮',
    '开发工具': '💻',
};

const DEFAULT_FOLDER_ICON = '📁';

export const FavoritesSidebar: React.FC<FavoritesSidebarProps> = React.memo(({
    favorites,
    selectedFolder,
    onSelectFolder,
    onCreateFolder,
    onEditFolder,
    onDeleteFolder,
    onInstallFolder,
    isCollapsed
}) => {
    const [hoveredFolder, setHoveredFolder] = useState<string | null>(null);
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

    const toggleExpand = (e: React.MouseEvent, folderId: string) => {
        e.stopPropagation();
        setExpandedFolders(prev => {
            const next = new Set(prev);
            if (next.has(folderId)) {
                next.delete(folderId);
            } else {
                next.add(folderId);
            }
            return next;
        });
    };

    const renderFolder = (folderData: FavoriteWithItemsAndApps) => {
        const { folder, items, children, depth } = folderData;
        const hasChildren = children.length > 0;
        const isExpanded = expandedFolders.has(folder.id);
        const isSelected = selectedFolder === folder.id;
        const isHovered = hoveredFolder === folder.id;
        const totalItems = items.length + children.reduce((sum, child) => sum + child.items.length, 0);

        const icon = FOLDER_ICONS[folder.name] || DEFAULT_FOLDER_ICON;

        return (
            <div key={folder.id}>
                <li
                    className={`sidebar-folder-item ${isSelected ? 'active' : ''}`}
                    style={{ paddingLeft: `${12 + depth * 16}px` }}
                    onClick={() => onSelectFolder(folder.id)}
                    onMouseEnter={() => setHoveredFolder(folder.id)}
                    onMouseLeave={() => setHoveredFolder(null)}
                    title={isCollapsed ? folder.name : undefined}
                >
                    <div className="folder-expand-btn" onClick={(e) => toggleExpand(e, folder.id)}>
                        {hasChildren && (
                            <span className={`expand-arrow ${isExpanded ? 'expanded' : ''}`}>
                                ▶
                            </span>
                        )}
                    </div>

                    <span className="sidebar-icon">
                        {icon}
                    </span>

                    <span className="folder-name">
                        {folder.name}
                        {!isCollapsed && totalItems > 0 && (
                            <span className="item-count">
                                ({totalItems})
                            </span>
                        )}
                    </span>

                    {isHovered && !isCollapsed && (
                        <div className="folder-actions">
                            <button
                                className="folder-action-btn"
                                onClick={(e) => { e.stopPropagation(); onInstallFolder(folder.id); }}
                                title="Install all in folder"
                            >
                                ⬇️
                            </button>
                            <button
                                className="folder-action-btn"
                                onClick={(e) => { e.stopPropagation(); onCreateFolder(folder.id); }}
                                title="Add subfolder"
                            >
                                ➕
                            </button>
                            <button
                                className="folder-action-btn"
                                onClick={(e) => { e.stopPropagation(); onEditFolder(folder.id); }}
                                title="Edit folder"
                            >
                                ✏️
                            </button>
                            <button
                                className="folder-action-btn danger"
                                onClick={(e) => { e.stopPropagation(); onDeleteFolder(folder.id); }}
                                title="Delete folder"
                            >
                                🗑️
                            </button>
                        </div>
                    )}
                </li>

                {hasChildren && isExpanded && (
                    <ul className="folder-children">
                        {children.map(child => renderFolder(child))}
                    </ul>
                )}
            </div>
        );
    };

    return (
        <aside className={`favorites-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
            <div className="favorites-header">
                <h2>我的收藏</h2>
                {!isCollapsed && (
                    <button
                        className="refresh-mini-btn"
                        onClick={() => onCreateFolder("")}
                        title="Create new folder"
                    >
                        ➕
                    </button>
                )}
            </div>

            <ul className="favorites-list">
                <li
                    className={`sidebar-folder-item ${selectedFolder === null ? 'active' : ''}`}
                    onClick={() => onSelectFolder(null)}
                    onMouseEnter={() => setHoveredFolder('__all__')}
                    onMouseLeave={() => setHoveredFolder(null)}
                    title={isCollapsed ? "All Apps" : undefined}
                >
                    <div className="folder-expand-btn"></div>
                    <span className="sidebar-icon">📦</span>
                    <span className="folder-name">全部应用</span>
                </li>

                {favorites.map(folder => renderFolder(folder))}
            </ul>
        </aside>
    );
});
