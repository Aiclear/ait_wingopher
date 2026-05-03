import React, { useState, useEffect } from 'react';
import { AppData, AppVersion, ConflictCheckResult } from '../types';

interface AppDetailPanelProps {
    app: AppData | null;
    isInstalled: boolean;
    hasUpdate: boolean;
    installedVersion?: string;
    versions: AppVersion[];
    conflictCheck?: ConflictCheckResult;
    isLoadingVersions: boolean;
    onClose: () => void;
    onInstall: (appId: string, version?: string) => void;
    onUninstall: (appId: string) => void;
    onUpgrade: (appId: string) => void;
    isInstalling?: boolean;
}

export const AppDetailPanel: React.FC<AppDetailPanelProps> = ({
    app,
    isInstalled,
    hasUpdate,
    installedVersion,
    versions,
    conflictCheck,
    isLoadingVersions,
    onClose,
    onInstall,
    onUninstall,
    onUpgrade,
    isInstalling
}) => {
    const [selectedVersion, setSelectedVersion] = useState<string>('');

    useEffect(() => {
        if (versions.length > 0) {
            const latestVersion = versions.find(v => v.isLatest) || versions[0];
            setSelectedVersion(latestVersion.version);
        }
    }, [versions]);

    if (!app) {
        return (
            <div className="detail-panel empty">
                <div className="detail-panel-empty-content">
                    <div className="empty-icon">📋</div>
                    <p>Select an application to view details</p>
                </div>
            </div>
        );
    }

    const handleInstall = () => {
        if (selectedVersion) {
            onInstall(app.id, selectedVersion);
        } else {
            onInstall(app.id);
        }
    };

    const canInstall = app.winget && app.winget !== 'na' && !isInstalling;
    const showVersionSelector = versions.length > 1 && !isInstalled;

    return (
        <div className="detail-panel">
            <div className="detail-panel-header">
                <h2>{app.content}</h2>
                <button className="detail-panel-close" onClick={onClose}>&times;</button>
            </div>

            <div className="detail-panel-content">
                <div className="detail-section">
                    <div className="detail-badges">
                        <span className={`detail-badge ${isInstalled ? 'installed' : 'available'}`}>
                            {isInstalled ? '✓ Installed' : '○ Available'}
                        </span>
                        {hasUpdate && (
                            <span className="detail-badge update">
                                🆙 Update Available
                            </span>
                        )}
                        {app.foss && (
                            <span className="detail-badge foss">
                                🔓 Open Source
                            </span>
                        )}
                        {app.is_system_app && (
                            <span className="detail-badge system">
                                🖥️ System App
                            </span>
                        )}
                    </div>
                </div>

                <div className="detail-section">
                    <h3 className="detail-section-title">Description</h3>
                    <p className="detail-description">{app.description}</p>
                </div>

                <div className="detail-section">
                    <h3 className="detail-section-title">Information</h3>
                    <div className="detail-info-grid">
                        <div className="detail-info-item">
                            <span className="detail-info-label">Category</span>
                            <span className="detail-info-value">{app.category}</span>
                        </div>
                        <div className="detail-info-item">
                            <span className="detail-info-label">Winget ID</span>
                            <span className="detail-info-value code">{app.winget || 'N/A'}</span>
                        </div>
                        {app.choco && app.choco !== 'na' && (
                            <div className="detail-info-item">
                                <span className="detail-info-label">Chocolatey</span>
                                <span className="detail-info-value code">{app.choco}</span>
                            </div>
                        )}
                        {isInstalled && installedVersion && (
                            <div className="detail-info-item">
                                <span className="detail-info-label">Installed Version</span>
                                <span className="detail-info-value">{installedVersion}</span>
                            </div>
                        )}
                    </div>
                </div>

                {showVersionSelector && (
                    <div className="detail-section">
                        <h3 className="detail-section-title">Version Selection</h3>
                        {isLoadingVersions ? (
                            <div className="loading-versions">
                                <span className="spinner"></span>
                                Loading available versions...
                            </div>
                        ) : (
                            <div className="version-selector">
                                <select
                                    value={selectedVersion}
                                    onChange={(e) => setSelectedVersion(e.target.value)}
                                    className="version-dropdown"
                                    disabled={isInstalling}
                                >
                                    {versions.map((version) => (
                                        <option key={version.version} value={version.version}>
                                            {version.version}
                                            {version.isLatest && ' (Latest)'}
                                            {version.source && ` [${version.source}]`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                )}

                {conflictCheck && conflictCheck.hasConflict && (
                    <div className="detail-section">
                        <div className={`conflict-warning ${conflictCheck.conflictType}`}>
                            <div className="conflict-icon">
                                {conflictCheck.conflictType === 'version_mismatch' ? '⚠️' : '🔗'}
                            </div>
                            <div className="conflict-content">
                                <h4 className="conflict-title">
                                    {conflictCheck.conflictType === 'version_mismatch'
                                        ? 'Version Mismatch'
                                        : 'Dependency Conflict'}
                                </h4>
                                <p className="conflict-message">{conflictCheck.message}</p>
                                {conflictCheck.conflictingApps && conflictCheck.conflictingApps.length > 0 && (
                                    <div className="conflicting-apps">
                                        <span className="conflict-label">Conflicts with:</span>
                                        <div className="conflict-app-list">
                                            {conflictCheck.conflictingApps.map((appName, idx) => (
                                                <span key={idx} className="conflict-app-tag">{appName}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div className="detail-section">
                    <h3 className="detail-section-title">Links</h3>
                    <div className="detail-links">
                        {app.link && (
                            <a
                                href={app.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="detail-link-btn"
                            >
                                🌐 Official Website
                            </a>
                        )}
                        {app.winget && app.winget !== 'na' && (
                            <a
                                href={`https://winget.run/pkg/${app.winget}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="detail-link-btn secondary"
                            >
                                📦 Winget Package
                            </a>
                        )}
                    </div>
                </div>
            </div>

            <div className="detail-panel-footer">
                {!isInstalled ? (
                    <button
                        className="install-btn"
                        onClick={handleInstall}
                        disabled={!canInstall || isInstalling}
                    >
                        {isInstalling ? (
                            <>
                                <span className="btn-spinner"></span>
                                Installing...
                            </>
                        ) : (
                            'Install'
                        )}
                    </button>
                ) : (
                    <div className="installed-actions">
                        {hasUpdate && (
                            <button
                                className="upgrade-btn"
                                onClick={() => onUpgrade(app.id)}
                                disabled={isInstalling}
                            >
                                {isInstalling ? (
                                    <>
                                        <span className="btn-spinner"></span>
                                        Updating...
                                    </>
                                ) : (
                                    'Update'
                                )}
                            </button>
                        )}
                        {!app.is_system_app && (
                            <button
                                className="uninstall-btn"
                                onClick={() => onUninstall(app.id)}
                                disabled={isInstalling}
                            >
                                Uninstall
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
