import React from 'react';
import { FavoriteWithItemsAndApps, FavoriteItemWithApp, InstallStatus } from '../types';

interface FavoriteItemsViewProps {
    favoriteData: FavoriteWithItemsAndApps | null;
    selectedApps: Set<string>;
    installedApps: Set<string>;
    appsWithUpdates: Set<string>;
    statuses: Record<string, InstallStatus>;
    onToggleApp: (id: string) => void;
    onEditItem: (item: FavoriteItemWithApp) => void;
    onUninstall: (id: string) => void;
    onUpgrade: (id: string) => void;
    onInstallSelected: () => void;
}

export const FavoriteItemsView: React.FC<FavoriteItemsViewProps> = React.memo(({
    favoriteData,
    selectedApps,
    installedApps,
    appsWithUpdates,
    statuses,
    onToggleApp,
    onEditItem,
    onUninstall,
    onUpgrade,
    onInstallSelected
}) => {
    if (!favoriteData) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">📁</div>
                <p>选择一个收藏夹查看其中的软件</p>
            </div>
        );
    }

    const { folder, items, children } = favoriteData;
    const batchInstallableItems = items.filter(item => item.include_in_batch && item.app && item.app.winget && item.app.winget !== 'na');

    const handleInstallAll = () => {
        onInstallSelected();
    };

    return (
        <div className="favorite-items-view">
            <div className="favorite-header">
                <div className="folder-info">
                    <h2>
                        <span className="folder-icon">📁</span>
                        {folder.name}
                    </h2>
                    {folder.description && (
                        <p className="folder-description">{folder.description}</p>
                    )}
                </div>
                <div className="favorite-actions">
                    {batchInstallableItems.length > 0 && (
                        <button
                            className="install-btn"
                            onClick={handleInstallAll}
                        >
                            一键安装 ({batchInstallableItems.length})
                        </button>
                    )}
                </div>
            </div>

            {children.length > 0 && (
                <div className="subfolders-section">
                    <h3>子文件夹</h3>
                    <div className="subfolders-grid">
                        {children.map(child => (
                            <div key={child.folder.id} className="subfolder-card">
                                <div className="subfolder-icon">📁</div>
                                <div className="subfolder-info">
                                    <h4>{child.folder.name}</h4>
                                    <span className="subfolder-count">
                                        {child.items.length} 个软件
                                    </span>
                                </div>
                                {child.items.filter(i => i.include_in_batch).length > 0 && (
                                    <button
                                        className="install-btn small"
                                        onClick={() => {
                                            // This would need to be handled at parent level
                                            console.log('Install subfolder:', child.folder.id);
                                        }}
                                    >
                                        安装
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="favorite-items-section">
                <h3>软件列表 ({items.length})</h3>

                {items.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">📦</div>
                        <p>此收藏夹暂无软件</p>
                        <p className="hint">从软件列表中选择软件并添加到收藏夹</p>
                    </div>
                ) : (
                    <div className="app-list">
                        {items.map(item => {
                            const app = item.app;
                            if (!app) return null;

                            const isSelected = selectedApps.has(app.id);
                            const isInstalled = installedApps.has(app.id);
                            const hasUpdate = appsWithUpdates.has(app.id);
                            const status = statuses[app.id];

                            return (
                                <div
                                    key={item.id}
                                    className={`app-list-item ${isSelected ? 'selected' : ''} ${isInstalled ? 'installed' : ''} ${hasUpdate ? 'has-update' : ''} ${!item.include_in_batch ? 'excluded' : ''}`}
                                    onClick={() => onToggleApp(app.id)}
                                >
                                    <div className="col-selection">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => {}}
                                            className="custom-checkbox"
                                            disabled={!item.include_in_batch}
                                        />
                                    </div>

                                    <div className="col-name">
                                        <div className="app-name-wrapper">
                                            <h3>{app.content}</h3>
                                            {!item.include_in_batch && (
                                                <span className="excluded-badge">已排除</span>
                                            )}
                                            {(item.install_dir || item.custom_args) && (
                                                <span className="custom-options-badge">⚙️ 自定义</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="col-description">
                                        <p title={app.description}>{app.description}</p>
                                        {item.install_dir && (
                                            <p className="install-path" title={item.install_dir}>
                                                📂 {item.install_dir}
                                            </p>
                                        )}
                                    </div>

                                    <div className="col-status">
                                        <div className="status-and-badge">
                                            {status && (
                                                <div className={`status-tag ${status.status}`}>
                                                    <span className="status-dot"></span>
                                                    {status.message}
                                                </div>
                                            )}
                                            {isInstalled && <span className="installed-badge">Installed</span>}
                                            {hasUpdate && <span className="update-badge">Update Available</span>}
                                        </div>
                                    </div>

                                    <div className="col-actions">
                                        <div className="action-buttons">
                                            <button
                                                className="edit-btn-small"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onEditItem(item);
                                                }}
                                                title="Edit options"
                                            >
                                                ⚙️
                                            </button>
                                            {hasUpdate && (
                                                <button
                                                    className="upgrade-btn-small"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onUpgrade(app.id);
                                                    }}
                                                    disabled={status?.status === 'installing'}
                                                >
                                                    Update
                                                </button>
                                            )}
                                            {isInstalled && !app.is_system_app && (
                                                <button
                                                    className="uninstall-btn-small"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onUninstall(app.id);
                                                    }}
                                                    disabled={status?.status === 'installing'}
                                                >
                                                    Uninstall
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
});
