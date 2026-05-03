import React, { useState, useEffect } from 'react';
import { FavoriteFolder, FavoriteWithItemsAndApps } from '../types';

interface FolderEditorModalProps {
    isOpen: boolean;
    mode: 'create' | 'edit';
    parentId: string;
    folder?: FavoriteFolder;
    allFolders: FavoriteWithItemsAndApps[];
    onSave: (name: string, parentId: string, description: string) => void;
    onCancel: () => void;
}

export const FolderEditorModal: React.FC<FolderEditorModalProps> = React.memo(({
    isOpen,
    mode,
    parentId,
    folder,
    allFolders,
    onSave,
    onCancel
}) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [selectedParent, setSelectedParent] = useState(parentId);

    useEffect(() => {
        if (mode === 'edit' && folder) {
            setName(folder.name);
            setDescription(folder.description);
            setSelectedParent(folder.parent_id);
        } else {
            setName('');
            setDescription('');
            setSelectedParent(parentId);
        }
    }, [mode, folder, parentId, isOpen]);

    if (!isOpen) return null;

    const flatFolders: { id: string; name: string; depth: number }[] = [];
    const flatten = (items: FavoriteWithItemsAndApps[], depth: number) => {
        for (const item of items) {
            if (mode === 'edit' && folder && item.folder.id === folder.id) {
                continue;
            }
            flatFolders.push({
                id: item.folder.id,
                name: item.folder.name,
                depth
            });
            flatten(item.children, depth + 1);
        }
    };
    flatten(allFolders, 0);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            onSave(name.trim(), selectedParent, description.trim());
        }
    };

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{mode === 'create' ? '创建收藏夹' : '编辑收藏夹'}</h3>
                    <button className="modal-close-btn" onClick={onCancel}>×</button>
                </div>

                <form onSubmit={handleSubmit} className="modal-body">
                    <div className="form-group">
                        <label htmlFor="folder-name">名称</label>
                        <input
                            id="folder-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="输入收藏夹名称"
                            autoFocus
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="parent-folder">父文件夹</label>
                        <select
                            id="parent-folder"
                            value={selectedParent}
                            onChange={(e) => setSelectedParent(e.target.value)}
                            className="form-select"
                        >
                            <option value="">根目录</option>
                            {flatFolders.map(f => (
                                <option key={f.id} value={f.id}>
                                    {'　'.repeat(f.depth)}{f.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="folder-desc">描述 (可选)</label>
                        <textarea
                            id="folder-desc"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="输入收藏夹描述"
                            rows={3}
                            className="form-textarea"
                        />
                    </div>
                </form>

                <div className="modal-footer">
                    <button type="button" className="secondary-btn" onClick={onCancel}>
                        取消
                    </button>
                    <button
                        type="button"
                        className="install-btn"
                        onClick={handleSubmit as any}
                        disabled={!name.trim()}
                    >
                        {mode === 'create' ? '创建' : '保存'}
                    </button>
                </div>
            </div>
        </div>
    );
});
