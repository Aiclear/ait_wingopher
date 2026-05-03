import React, { useState } from 'react';
import { FavoriteWithItemsAndApps } from '../types';

type SidebarTab = 'categories' | 'favorites';

interface UnifiedSidebarProps {
    mode: SidebarTab;
    onModeChange: (mode: SidebarTab) => void;
    
    // Categories props
    categories: string[];
    selectedCategory: string;
    onSelectCategory: (category: string) => void;
    onRefresh: () => void;
    
    // Favorites props
    favorites: FavoriteWithItemsAndApps[];
    selectedFolder: string | null;
    onSelectFolder: (folderId: string | null) => void;
    onCreateFolder: (parentId: string) => void;
    onEditFolder: (folderId: string) => void;
    onDeleteFolder: (folderId: string) => void;
    onInstallFolder: (folderId: string) => void;
    
    isCollapsed: boolean;
    onToggleCollapse: () => void;
}

const CATEGORY_ICONS: Record<string, string> = {
    'Utilities': '🛠️',
    'Document': '📄',
    'Pro Tools': '⚙️',
    'AI-Automation': '🤖',
    'Multimedia Tools': '🎬',
    'Development': '💻',
    'Microsoft Tools': '🪟',
    'Browsers': '🌐',
    'Communications': '💬',
    'Games': '🎮',
    'Office': '🏢',
    'System': '🖥️',
    'Security': '🛡️',
    'All': '📦',
    'Installed': '✅',
    'Updates': '🆙'
};

const FOLDER_ICONS: Record<string, string> = {
    '工作常用': '💼',
    '个人娱乐': '🎮',
    '开发工具': '💻',
};

const DEFAULT_FOLDER_ICON = '📁';

export const UnifiedSidebar: React.FC<UnifiedSidebarProps> = React.memo(({
    mode,
    onModeChange,
    categories,
    selectedCategory,
    onSelectCategory,
    onRefresh,
    favorites,
    selectedFolder,
    onSelectFolder,
    onCreateFolder,
    onEditFolder,
    onDeleteFolder,
    onInstallFolder,
    isCollapsed,
    onToggleCollapse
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

    const renderFolder = (folderData: FavoriteWithItemsAndApps): React.ReactNode => {
        const { folder, children, depth } = folderData;
        const hasChildren = children.length > 0;
        const isExpanded = expandedFolders.has(folder.id);
        const isSelected = selectedFolder === folder.id;
        const isHovered = hoveredFolder === folder.id;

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
        <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
            <button 
                className="sidebar-toggle" 
                onClick={onToggleCollapse}
                title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
                {isCollapsed ? '→' : '←'}
            </button>

            <div className="sidebar-tabs">
                <button
                    className={`sidebar-tab ${mode === 'categories' ? 'active' : ''}`}
                    onClick={() => {
                        onModeChange('categories');
                        onSelectFolder(null);
                    }}
                    title={isCollapsed ? "Categories" : undefined}
                >
                    {isCollapsed ? '📦' : '分类'}
                </button>
                <button
                    className={`sidebar-tab ${mode === 'favorites' ? 'active' : ''}`}
                    onClick={() => {
                        onModeChange('favorites');
                        onSelectCategory('All');
                    }}
                    title={isCollapsed ? "Favorites" : undefined}
                >
                    {isCollapsed ? '⭐' : '收藏'}
                </button>
            </div>

            {mode === 'categories' ? (
                <>
                    <div className="sidebar-header">
                        <h2>分类</h2>
                        <button className="refresh-mini-btn" onClick={onRefresh} title="Refresh installed apps">
                            🔄
                        </button>
                    </div>
                    <ul>
                        {categories.map(category => (
                            <li 
                                key={category}
                                className={selectedCategory === category ? 'active' : ''}
                                onClick={() => onSelectCategory(category)}
                                title={isCollapsed ? category : undefined}
                            >
                                <span className="sidebar-icon">
                                    {CATEGORY_ICONS[category] || '📁'}
                                </span>
                                <span>{category}</span>
                            </li>
                        ))}
                    </ul>
                </>
            ) : (
                <>
                    <div className="sidebar-header">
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
                            title={isCollapsed ? "All Apps" : undefined}
                        >
                            <div className="folder-expand-btn"></div>
                            <span className="sidebar-icon">📦</span>
                            <span className="folder-name">全部应用</span>
                        </li>

                        {favorites.map(folder => renderFolder(folder))}
                    </ul>
                </>
            )}
        </aside>
    );
});
