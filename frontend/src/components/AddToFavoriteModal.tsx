import React, { useState } from 'react';
import { FavoriteFolder, FavoriteWithItemsAndApps, AppData } from '../types';

interface AddToFavoriteModalProps {
    isOpen: boolean;
    app: AppData | null;
    allFolders: FavoriteWithItemsAndApps[];
    existingFolders: FavoriteFolder[];
    onAdd: (folderId: string, installDir: string, customArgs: string) => void;
    onCreateFolder: (name: string) => void;
    onCancel: () => void;
}

export const AddToFavoriteModal: React.FC<AddToFavoriteModalProps> = React.memo(({
    isOpen,
    app,
    allFolders,
    existingFolders,
    onAdd,
    onCreateFolder,
    onCancel
}) => {
    const [selectedFolder, setSelectedFolder] = useState<string>('');
    const [installDir, setInstallDir] = useState('');
    const [customArgs, setCustomArgs] = useState('');
    const [showCreateFolder, setShowCreateFolder] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');

    if (!isOpen || !app) return null;

    const flatFolders: { id: string; name: string; depth: number; alreadyAdded: boolean }[] = [];
    const flatten = (items: FavoriteWithItemsAndApps[], depth: number) => {
        for (const item of items) {
            const alreadyAdded = existingFolders.some(f => f.id === item.folder.id);
            flatFolders.push({
                id: item.folder.id,
                name: item.folder.name,
                depth,
                alreadyAdded
            });
            flatten(item.children, depth + 1);
        }
    };
    flatten(allFolders, 0);

    const handleAdd = () => {
        if (selectedFolder) {
            onAdd(selectedFolder, installDir, customArgs);
        }
    };

    const handleCreateFolder = () => {
        if (newFolderName.trim()) {
            onCreateFolder(newFolderName.trim());
            setShowCreateFolder(false);
            setNewFolderName('');
        }
    };

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>添加到收藏夹</h3>
                    <button className="modal-close-btn" onClick={onCancel}>×</button>
                </div>

                <div className="modal-body">
                    <div className="selected-app-info">
                        <div className="app-icon">📦</div>
                        <div className="app-details">
                            <h4>{app.content}</h4>
                            <p className="app-id">{app.winget}</p>
                        </div>
                    </div>

                    {existingFolders.length > 0 && (
                        <div className="existing-folders-notice">
                            <p>已存在于以下收藏夹：</p>
                            <div className="existing-folder-tags">
                                {existingFolders.map(f => (
                                    <span key={f.id} className="folder-tag">
                                        {f.name}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="form-group">
                        <label>选择收藏夹</label>
                        <div className="folder-list-radio">
                            {flatFolders.map(f => (
                                <label
                                    key={f.id}
                                    className={`radio-option ${f.alreadyAdded ? 'disabled' : ''}`}
                                >
                                    <input
                                        type="radio"
                                        name="folder"
                                        value={f.id}
                                        checked={selectedFolder === f.id}
                                        onChange={(e) => setSelectedFolder(e.target.value)}
                                        disabled={f.alreadyAdded}
                                    />
                                    <span className="radio-label">
                                        {'　'.repeat(f.depth)}
                                        {f.name}
                                        {f.alreadyAdded && <span className="already-added"> (已添加)</span>}
                                    </span>
                                </label>
                            ))}
                        </div>

                        {!showCreateFolder ? (
                            <button
                                type="button"
                                className="link-btn"
                                onClick={() => setShowCreateFolder(true)}
                            >
                                ➕ 创建新收藏夹
                            </button>
                        ) : (
                            <div className="create-folder-inline">
                                <input
                                    type="text"
                                    value={newFolderName}
                                    onChange={(e) => setNewFolderName(e.target.value)}
                                    placeholder="输入新收藏夹名称"
                                    className="form-input small"
                                />
                                <button
                                    type="button"
                                    className="secondary-btn small"
                                    onClick={handleCreateFolder}
                                    disabled={!newFolderName.trim()}
                                >
                                    创建
                                </button>
                                <button
                                    type="button"
                                    className="link-btn"
                                    onClick={() => {
                                        setShowCreateFolder(false);
                                        setNewFolderName('');
                                    }}
                                >
                                    取消
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="add-install-dir">
                            安装目录 (可选)
                        </label>
                        <input
                            id="add-install-dir"
                            type="text"
                            value={installDir}
                            onChange={(e) => setInstallDir(e.target.value)}
                            placeholder="例如: D:\Programs\MyApp"
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="add-custom-args">
                            自定义参数 (可选)
                        </label>
                        <input
                            id="add-custom-args"
                            type="text"
                            value={customArgs}
                            onChange={(e) => setCustomArgs(e.target.value)}
                            placeholder="例如: --scope user --architecture x64"
                            className="form-input"
                        />
                    </div>
                </div>

                <div className="modal-footer">
                    <button type="button" className="secondary-btn" onClick={onCancel}>
                        取消
                    </button>
                    <button
                        type="button"
                        className="install-btn"
                        onClick={handleAdd}
                        disabled={!selectedFolder}
                    >
                        添加
                    </button>
                </div>
            </div>
        </div>
    );
});
