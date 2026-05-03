import React, { useState, useEffect } from 'react';
import { FavoriteItemWithApp, AppData } from '../types';

interface FavoriteItemEditorProps {
    isOpen: boolean;
    item: FavoriteItemWithApp | null;
    onSave: (installDir: string, customArgs: string, includeInBatch: boolean) => void;
    onCancel: () => void;
    onRemove: () => void;
}

export const FavoriteItemEditor: React.FC<FavoriteItemEditorProps> = React.memo(({
    isOpen,
    item,
    onSave,
    onCancel,
    onRemove
}) => {
    const [installDir, setInstallDir] = useState('');
    const [customArgs, setCustomArgs] = useState('');
    const [includeInBatch, setIncludeInBatch] = useState(true);

    useEffect(() => {
        if (item) {
            setInstallDir(item.install_dir || '');
            setCustomArgs(item.custom_args || '');
            setIncludeInBatch(item.include_in_batch);
        }
    }, [item, isOpen]);

    if (!isOpen || !item) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(installDir, customArgs, includeInBatch);
    };

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>编辑安装选项</h3>
                    <button className="modal-close-btn" onClick={onCancel}>×</button>
                </div>

                <form onSubmit={handleSubmit} className="modal-body">
                    <div className="selected-app-info">
                        <div className="app-icon">📦</div>
                        <div className="app-details">
                            <h4>{item.app?.content || 'Unknown App'}</h4>
                            <p className="app-id">{item.app?.winget || item.app_id}</p>
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="install-dir">
                            安装目录
                            <span className="help-text">
                                (指定 winget --location 参数，部分软件支持)
                            </span>
                        </label>
                        <input
                            id="install-dir"
                            type="text"
                            value={installDir}
                            onChange={(e) => setInstallDir(e.target.value)}
                            placeholder="例如: D:\Programs\MyApp"
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="custom-args">
                            自定义参数
                            <span className="help-text">
                                (传递给 winget install 的额外参数)
                            </span>
                        </label>
                        <input
                            id="custom-args"
                            type="text"
                            value={customArgs}
                            onChange={(e) => setCustomArgs(e.target.value)}
                            placeholder="例如: --scope user --architecture x64"
                            className="form-input"
                        />
                    </div>

                    <div className="form-group checkbox-group">
                        <label>
                            <input
                                type="checkbox"
                                checked={includeInBatch}
                                onChange={(e) => setIncludeInBatch(e.target.checked)}
                                className="custom-checkbox"
                            />
                            <span>包含在批量安装中</span>
                        </label>
                        <p className="help-text">
                            取消勾选后，此软件不会随收藏夹一键安装
                        </p>
                    </div>
                </form>

                <div className="modal-footer">
                    <button
                        type="button"
                        className="secondary-btn danger"
                        onClick={onRemove}
                    >
                        从收藏夹移除
                    </button>
                    <div className="footer-right">
                        <button type="button" className="secondary-btn" onClick={onCancel}>
                            取消
                        </button>
                        <button type="button" className="install-btn" onClick={handleSubmit as any}>
                            保存
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
});
