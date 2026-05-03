import React, { useState, useEffect } from 'react';
import { Source, SourceType } from '../types';

interface SourceSettingsProps {
    sources: Source[];
    systemSources: Source[];
    onToggleSource: (sourceId: string) => void;
    onAddSource: (name: string, url: string, sourceType: string) => Promise<boolean>;
    onRemoveSource: (name: string) => Promise<boolean>;
    onRefreshSource: (name: string) => Promise<boolean>;
    onClose: () => void;
    isLoading: boolean;
}

const SOURCE_TYPE_ICONS: Record<SourceType, string> = {
    'winget': '📦',
    'msstore': '🏪',
    'custom': '🔧'
};

const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
    'winget': 'Winget Repository',
    'msstore': 'Microsoft Store',
    'custom': 'Custom Repository'
};

export const SourceSettings: React.FC<SourceSettingsProps> = React.memo(({
    sources,
    systemSources,
    onToggleSource,
    onAddSource,
    onRemoveSource,
    onRefreshSource,
    onClose,
    isLoading
}) => {
    const [showAddForm, setShowAddForm] = useState(false);
    const [newSourceName, setNewSourceName] = useState('');
    const [newSourceUrl, setNewSourceUrl] = useState('');
    const [newSourceType, setNewSourceType] = useState<string>('custom');
    const [addingSource, setAddingSource] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        if (message) {
            const timer = setTimeout(() => setMessage(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [message]);

    const handleAddSource = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSourceName.trim() || !newSourceUrl.trim()) {
            setMessage({ type: 'error', text: 'Please fill in all fields' });
            return;
        }

        setAddingSource(true);
        try {
            const success = await onAddSource(newSourceName.trim(), newSourceUrl.trim(), newSourceType);
            if (success) {
                setMessage({ type: 'success', text: 'Source added successfully!' });
                setNewSourceName('');
                setNewSourceUrl('');
                setShowAddForm(false);
            } else {
                setMessage({ type: 'error', text: 'Failed to add source. Please check the URL and try again.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An error occurred while adding the source.' });
        } finally {
            setAddingSource(false);
        }
    };

    const handleRemoveSource = async (name: string, isBuiltIn: boolean) => {
        if (isBuiltIn) {
            setMessage({ type: 'error', text: 'Cannot remove built-in sources' });
            return;
        }

        if (!confirm(`Are you sure you want to remove the source "${name}"?`)) {
            return;
        }

        try {
            const success = await onRemoveSource(name);
            if (success) {
                setMessage({ type: 'success', text: 'Source removed successfully!' });
            } else {
                setMessage({ type: 'error', text: 'Failed to remove source.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An error occurred while removing the source.' });
        }
    };

    const handleRefreshSource = async (name: string) => {
        try {
            const success = await onRefreshSource(name);
            if (success) {
                setMessage({ type: 'success', text: `Source "${name}" refreshed successfully!` });
            } else {
                setMessage({ type: 'error', text: `Failed to refresh source "${name}".` });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An error occurred while refreshing the source.' });
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="source-settings-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Package Sources</h2>
                    <button className="modal-close-btn" onClick={onClose}>×</button>
                </div>

                {message && (
                    <div className={`message-bar ${message.type}`}>
                        {message.text}
                    </div>
                )}

                <div className="modal-content">
                    <div className="sources-section">
                        <div className="section-header">
                            <h3>Configured Sources</h3>
                            <button 
                                className="secondary-btn"
                                onClick={() => setShowAddForm(!showAddForm)}
                            >
                                {showAddForm ? 'Cancel' : '+ Add Source'}
                            </button>
                        </div>

                        {showAddForm && (
                            <form className="add-source-form" onSubmit={handleAddSource}>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Source Name</label>
                                        <input
                                            type="text"
                                            value={newSourceName}
                                            onChange={e => setNewSourceName(e.target.value)}
                                            placeholder="e.g., MyRepo"
                                            disabled={addingSource}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Source Type</label>
                                        <select
                                            value={newSourceType}
                                            onChange={e => setNewSourceType(e.target.value)}
                                            disabled={addingSource}
                                        >
                                            <option value="winget">Winget Repository</option>
                                            <option value="custom">Custom Repository</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Source URL</label>
                                    <input
                                        type="text"
                                        value={newSourceUrl}
                                        onChange={e => setNewSourceUrl(e.target.value)}
                                        placeholder="https://example.com/winget"
                                        disabled={addingSource}
                                    />
                                </div>
                                <button 
                                    type="submit" 
                                    className="install-btn"
                                    disabled={addingSource}
                                >
                                    {addingSource ? 'Adding...' : 'Add Source'}
                                </button>
                            </form>
                        )}

                        {isLoading ? (
                            <div className="loading-indicator">Loading sources...</div>
                        ) : sources.length === 0 ? (
                            <div className="empty-sources">
                                <p>No sources configured. Using default sources.</p>
                            </div>
                        ) : (
                            <div className="sources-list">
                                {sources.map(source => (
                                    <div 
                                        key={source.id} 
                                        className={`source-item ${!source.enabled ? 'disabled' : ''}`}
                                    >
                                        <div className="source-info">
                                            <span className="source-icon">
                                                {SOURCE_TYPE_ICONS[source.type]}
                                            </span>
                                            <div className="source-details">
                                                <h4>
                                                    {source.name}
                                                    {source.is_built_in && (
                                                        <span className="built-in-badge">Built-in</span>
                                                    )}
                                                </h4>
                                                <p className="source-type">
                                                    {SOURCE_TYPE_LABELS[source.type]}
                                                </p>
                                                {source.url && (
                                                    <p className="source-url">{source.url}</p>
                                                )}
                                                {source.description && (
                                                    <p className="source-desc">{source.description}</p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="source-actions">
                                            <label className="toggle-switch">
                                                <input
                                                    type="checkbox"
                                                    checked={source.enabled}
                                                    onChange={() => onToggleSource(source.id)}
                                                />
                                                <span className="toggle-slider"></span>
                                            </label>
                                            <button
                                                className="icon-btn"
                                                onClick={() => handleRefreshSource(source.name)}
                                                title="Refresh source"
                                            >
                                                🔄
                                            </button>
                                            {!source.is_built_in && (
                                                <button
                                                    className="icon-btn danger"
                                                    onClick={() => handleRemoveSource(source.name, source.is_built_in)}
                                                    title="Remove source"
                                                >
                                                    🗑️
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {systemSources.length > 0 && (
                        <div className="sources-section">
                            <div className="section-header">
                                <h3>System Sources (winget)</h3>
                            </div>
                            <div className="sources-list system-sources">
                                {systemSources.map(source => (
                                    <div key={source.id} className="source-item system">
                                        <div className="source-info">
                                            <span className="source-icon">
                                                {SOURCE_TYPE_ICONS[source.type] || '📦'}
                                            </span>
                                            <div className="source-details">
                                                <h4>{source.name}</h4>
                                                <p className="source-type">
                                                    {SOURCE_TYPE_LABELS[source.type] || source.type}
                                                </p>
                                                {source.url && (
                                                    <p className="source-url">{source.url}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="info-box">
                        <h4>💡 About Package Sources</h4>
                        <p>
                            WinGet supports multiple package sources. The default sources are:
                        </p>
                        <ul>
                            <li><strong>Winget Community Repository</strong> - The official community-maintained repository</li>
                            <li><strong>Microsoft Store</strong> - Apps from the Microsoft Store</li>
                        </ul>
                        <p>
                            You can add custom third-party repositories or disable sources to filter the app list.
                            Disabled sources will not appear in the application list.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
});
