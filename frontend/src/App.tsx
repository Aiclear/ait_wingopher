import { useState, useCallback, useEffect } from 'react';
import './App.css';
import { useInstallManager } from './hooks/useInstallManager';
import { useFavorites } from './hooks/useFavorites';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AppListItem } from './components/AppListItem';
import { Terminal } from './components/Terminal';
import { Splash } from './components/Splash';
import { ConfirmModal } from './components/ConfirmModal';
import { FavoritesSidebar } from './components/FavoritesSidebar';
import { FolderEditorModal } from './components/FolderEditorModal';
import { FavoriteItemEditor } from './components/FavoriteItemEditor';
import { AddToFavoriteModal } from './components/AddToFavoriteModal';
import { FavoriteItemsView } from './components/FavoriteItemsView';
import { 
    AppData, 
    FavoriteWithItemsAndApps, 
    FavoriteItemWithApp,
    InstallWithOptions
} from './types';

type ViewMode = 'categories' | 'favorites';

function App() {
    const {
        apps,
        filteredApps,
        selectedApps,
        categories,
        search,
        setSearch,
        selectedCategory,
        setSelectedCategory,
        statuses,
        isAdmin,
        hasWinget,
        installedApps,
        appsWithUpdates,
        toggleApp,
        install,
        uninstall,
        upgrade,
        selectAll,
        clearSelection,
        refreshInstalled,
        isLoading
    } = useInstallManager();

    const {
        nestedFavorites,
        selectedFolder,
        setSelectedFolder,
        favoritesWithApps,
        getFolderById,
        getItemsForFolder,
        isAppInAnyFavorite,
        getFoldersContainingApp,
        createFolder,
        updateFolder,
        deleteFolder,
        installFolder,
        addItem,
        updateItem,
        removeItem,
        installWithOptions,
        refreshFavorites
    } = useFavorites(apps);

    const [viewMode, setViewMode] = useState<ViewMode>('categories');
    const [showTerminal, setShowTerminal] = useState(false);
    const [confirmUninstall, setConfirmUninstall] = useState<{id: string, name: string} | null>(null);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
        return localStorage.getItem('sidebar_collapsed') === 'true';
    });

    const [folderEditor, setFolderEditor] = useState<{
        isOpen: boolean;
        mode: 'create' | 'edit';
        parentId: string;
        folderId?: string;
    } | null>(null);

    const [itemEditor, setItemEditor] = useState<{
        isOpen: boolean;
        item: FavoriteItemWithApp;
    } | null>(null);

    const [addToFavorite, setAddToFavorite] = useState<{
        isOpen: boolean;
        app: AppData;
    } | null>(null);

    const [confirmDeleteFolder, setConfirmDeleteFolder] = useState<{
        folderId: string;
        folderName: string;
        hasChildren: boolean;
    } | null>(null);

    const toggleSidebar = useCallback(() => {
        setIsSidebarCollapsed(prev => {
            const newValue = !prev;
            localStorage.setItem('sidebar_collapsed', String(newValue));
            return newValue;
        });
    }, []);

    useEffect(() => {
        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault();
        };
        document.addEventListener('contextmenu', handleContextMenu);
        return () => {
            document.removeEventListener('contextmenu', handleContextMenu);
        };
    }, []);

    const handleInstall = useCallback(() => {
        install();
        setShowTerminal(true);
    }, [install]);

    const handleUpgrade = useCallback((id: string) => {
        upgrade(id);
        setShowTerminal(true);
    }, [upgrade]);

    const handleUninstallRequest = useCallback((id: string) => {
        const app = filteredApps.find(a => a.id === id);
        if (app) {
            setConfirmUninstall({id, name: app.content});
        }
    }, [filteredApps]);

    const confirmAction = useCallback(() => {
        if (confirmUninstall) {
            uninstall(confirmUninstall.id);
            setConfirmUninstall(null);
            setShowTerminal(true);
        }
    }, [confirmUninstall, uninstall]);

    const handleCreateFolder = useCallback((parentId: string = "") => {
        setFolderEditor({
            isOpen: true,
            mode: 'create',
            parentId
        });
    }, []);

    const handleEditFolder = useCallback((folderId: string) => {
        setFolderEditor({
            isOpen: true,
            mode: 'edit',
            parentId: "",
            folderId
        });
    }, []);

    const handleDeleteFolder = useCallback((folderId: string) => {
        const folderData = favoritesWithApps.find(f => f.folder.id === folderId);
        if (folderData) {
            const hasChildren = nestedFavorites.some(nested => {
                const checkChildren = (items: FavoriteWithItemsAndApps[]): boolean => {
                    for (const item of items) {
                        if (item.folder.id === folderId) return item.children.length > 0;
                        if (checkChildren(item.children)) return true;
                    }
                    return false;
                };
                return checkChildren(nestedFavorites);
            });
            setConfirmDeleteFolder({
                folderId,
                folderName: folderData.folder.name,
                hasChildren: false
            });
        }
    }, [favoritesWithApps, nestedFavorites]);

    const confirmDeleteFolderAction = useCallback(async (recursive: boolean) => {
        if (confirmDeleteFolder) {
            try {
                await deleteFolder(confirmDeleteFolder.folderId, recursive);
                if (selectedFolder === confirmDeleteFolder.folderId) {
                    setSelectedFolder(null);
                }
            } catch (error) {
                console.error('Failed to delete folder:', error);
            }
            setConfirmDeleteFolder(null);
        }
    }, [confirmDeleteFolder, deleteFolder, selectedFolder, setSelectedFolder]);

    const handleInstallFolder = useCallback(async (folderId: string) => {
        setShowTerminal(true);
        await installFolder(folderId);
        await refreshInstalled();
    }, [installFolder, refreshInstalled]);

    const handleEditItem = useCallback((item: FavoriteItemWithApp) => {
        setItemEditor({
            isOpen: true,
            item
        });
    }, []);

    const handleAddToFavorite = useCallback((app: AppData) => {
        setAddToFavorite({
            isOpen: true,
            app
        });
    }, []);

    const handleSaveFolder = useCallback(async (name: string, parentId: string, description: string) => {
        try {
            if (folderEditor?.mode === 'create') {
                const newFolder = await createFolder(name, parentId, description);
                if (viewMode === 'favorites') {
                    setSelectedFolder(newFolder.id);
                }
            } else if (folderEditor?.mode === 'edit' && folderEditor.folderId) {
                await updateFolder(folderEditor.folderId, name, description);
            }
        } catch (error) {
            console.error('Failed to save folder:', error);
        }
        setFolderEditor(null);
    }, [folderEditor, createFolder, updateFolder, viewMode, setSelectedFolder]);

    const handleSaveItem = useCallback(async (installDir: string, customArgs: string, includeInBatch: boolean) => {
        if (itemEditor?.item) {
            try {
                await updateItem(itemEditor.item.id, installDir, customArgs, includeInBatch);
            } catch (error) {
                console.error('Failed to save item:', error);
            }
        }
        setItemEditor(null);
    }, [itemEditor, updateItem]);

    const handleRemoveItem = useCallback(async () => {
        if (itemEditor?.item) {
            try {
                await removeItem(itemEditor.item.id);
            } catch (error) {
                console.error('Failed to remove item:', error);
            }
        }
        setItemEditor(null);
    }, [itemEditor, removeItem]);

    const handleAddAppToFolder = useCallback(async (folderId: string, installDir: string, customArgs: string) => {
        if (addToFavorite?.app) {
            try {
                await addItem(folderId, addToFavorite.app.id, installDir, customArgs);
            } catch (error) {
                console.error('Failed to add item:', error);
            }
        }
        setAddToFavorite(null);
    }, [addToFavorite, addItem]);

    const handleCreateFolderFromModal = useCallback(async (name: string) => {
        try {
            const newFolder = await createFolder(name, "", "");
            if (addToFavorite?.app) {
                await addItem(newFolder.id, addToFavorite.app.id, "", "");
            }
        } catch (error) {
            console.error('Failed to create folder:', error);
        }
    }, [addToFavorite, createFolder, addItem]);

    const handleInstallFavoriteItems = useCallback(async () => {
        if (!selectedFolder) return;
        
        const items = getItemsForFolder(selectedFolder);
        const options: InstallWithOptions[] = items
            .filter(item => item.include_in_batch)
            .map(item => ({
                app_id: item.app_id,
                install_dir: item.install_dir,
                custom_args: item.custom_args
            }));

        if (options.length > 0) {
            setShowTerminal(true);
            await installWithOptions(options);
            await refreshInstalled();
        }
    }, [selectedFolder, getItemsForFolder, installWithOptions, refreshInstalled]);

    const getEditingFolder = () => {
        if (!folderEditor) return undefined;
        if (folderEditor.mode === 'edit' && folderEditor.folderId) {
            return getFolderById(folderEditor.folderId)?.folder;
        }
        return undefined;
    };

    const getSelectedFavoriteData = (): FavoriteWithItemsAndApps | null => {
        if (!selectedFolder) return null;
        
        const findInNested = (items: FavoriteWithItemsAndApps[]): FavoriteWithItemsAndApps | null => {
            for (const item of items) {
                if (item.folder.id === selectedFolder) {
                    return item;
                }
                const found = findInNested(item.children);
                if (found) return found;
            }
            return null;
        };
        
        return findInNested(nestedFavorites);
    };

    const selectedFavoriteData = getSelectedFavoriteData();

    if (isLoading) {
        return <Splash />;
    }

    return (
        <div className={`container ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
            <div className="sidebars-container">
                <Sidebar 
                    categories={categories}
                    selectedCategory={viewMode === 'categories' ? selectedCategory : ''}
                    onSelectCategory={(cat) => {
                        setViewMode('categories');
                        setSelectedCategory(cat);
                        setSelectedFolder(null);
                    }}
                    onRefresh={refreshInstalled}
                    isCollapsed={isSidebarCollapsed}
                    onToggleCollapse={toggleSidebar}
                />

                <div className="sidebar-divider"></div>

                <FavoritesSidebar
                    favorites={nestedFavorites}
                    selectedFolder={selectedFolder}
                    onSelectFolder={(folderId) => {
                        setSelectedFolder(folderId);
                        if (folderId) {
                            setViewMode('favorites');
                        }
                    }}
                    onCreateFolder={handleCreateFolder}
                    onEditFolder={handleEditFolder}
                    onDeleteFolder={handleDeleteFolder}
                    onInstallFolder={handleInstallFolder}
                    isCollapsed={isSidebarCollapsed}
                />
            </div>
            
            <main className="content">
                {!isAdmin && (
                    <div className="alert warning">
                        ⚠️ Running without Admin rights. Some apps may fail to install.
                    </div>
                )}
                {!hasWinget && (
                    <div className="alert error">
                        ❌ Winget not found! Please install App Installer from Microsoft Store.
                    </div>
                )}

                {viewMode === 'categories' || selectedFolder === null ? (
                    <>
                        <Header 
                            search={search}
                            onSearchChange={setSearch}
                            selectedCount={selectedApps.size}
                            onInstall={handleInstall}
                            onSelectAll={selectAll}
                            onClearSelection={clearSelection}
                            canInstall={hasWinget}
                        />
                        
                        <div className="app-list-header">
                            <div className="col-selection"></div>
                            <div className="col-name">Name</div>
                            <div className="col-description">Description</div>
                            <div className="col-status">Status</div>
                            <div className="col-actions">Actions</div>
                        </div>
                        
                        <div className="app-list">
                            {filteredApps.length > 0 ? (
                                filteredApps.map(app => (
                                    <div key={app.id} style={{ position: 'relative' }}>
                                        <AppListItem 
                                            app={app}
                                            isSelected={selectedApps.has(app.id)}
                                            isInstalled={installedApps.has(app.id)}
                                            hasUpdate={appsWithUpdates.has(app.id)}
                                            status={statuses[app.id]}
                                            onToggle={toggleApp}
                                            onUninstall={handleUninstallRequest}
                                            onUpgrade={handleUpgrade}
                                        />
                                        <button
                                            className="add-to-favorite-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleAddToFavorite(app);
                                            }}
                                            title="Add to favorites"
                                            style={{
                                                position: 'absolute',
                                                right: '200px',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                background: 'none',
                                                border: 'none',
                                                fontSize: '1rem',
                                                cursor: 'pointer',
                                                opacity: isAppInAnyFavorite(app.id) ? 1 : 0.3,
                                                padding: '4px 6px',
                                                borderRadius: '4px',
                                                transition: 'opacity 0.1s, background-color 0.1s'
                                            }}
                                            onMouseEnter={(e) => {
                                                (e.target as HTMLElement).style.opacity = '1';
                                                (e.target as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                                            }}
                                            onMouseLeave={(e) => {
                                                (e.target as HTMLElement).style.opacity = isAppInAnyFavorite(app.id) ? '1' : '0.3';
                                                (e.target as HTMLElement).style.backgroundColor = 'transparent';
                                            }}
                                        >
                                            ⭐
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-state">
                                    <div className="empty-state-icon">🔍</div>
                                    <p>No applications found matching your criteria.</p>
                                    <button className="secondary-btn" onClick={() => {setSearch(''); setSelectedCategory('All');}}>
                                        Clear all filters
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                ) : selectedFavoriteData ? (
                    <FavoriteItemsView
                        favoriteData={selectedFavoriteData}
                        selectedApps={selectedApps}
                        installedApps={installedApps}
                        appsWithUpdates={appsWithUpdates}
                        statuses={statuses}
                        onToggleApp={toggleApp}
                        onEditItem={handleEditItem}
                        onUninstall={handleUninstallRequest}
                        onUpgrade={handleUpgrade}
                        onInstallSelected={handleInstallFavoriteItems}
                    />
                ) : null}

                <button 
                    className={`terminal-toggle-btn ${showTerminal ? 'active' : ''}`}
                    onClick={() => setShowTerminal(!showTerminal)}
                >
                    {showTerminal ? 'Hide Terminal' : 'Show Terminal'}
                    {Object.values(statuses).some(s => s.status === 'installing') && <span className="pulse-dot"></span>}
                </button>

                {showTerminal && (
                    <Terminal 
                        statuses={statuses} 
                        onClose={() => setShowTerminal(false)} 
                    />
                )}

                {confirmUninstall && (
                    <ConfirmModal 
                        title="Uninstall Application"
                        message={`Are you sure you want to uninstall ${confirmUninstall.name}?`}
                        onConfirm={confirmAction}
                        onCancel={() => setConfirmUninstall(null)}
                    />
                )}

                {folderEditor && (
                    <FolderEditorModal
                        isOpen={folderEditor.isOpen}
                        mode={folderEditor.mode}
                        parentId={folderEditor.parentId}
                        folder={getEditingFolder()}
                        allFolders={nestedFavorites}
                        onSave={handleSaveFolder}
                        onCancel={() => setFolderEditor(null)}
                    />
                )}

                {itemEditor && (
                    <FavoriteItemEditor
                        isOpen={itemEditor.isOpen}
                        item={itemEditor.item}
                        onSave={handleSaveItem}
                        onCancel={() => setItemEditor(null)}
                        onRemove={handleRemoveItem}
                    />
                )}

                {addToFavorite && (
                    <AddToFavoriteModal
                        isOpen={addToFavorite.isOpen}
                        app={addToFavorite.app}
                        allFolders={nestedFavorites}
                        existingFolders={getFoldersContainingApp(addToFavorite.app.id)}
                        onAdd={handleAddAppToFolder}
                        onCreateFolder={handleCreateFolderFromModal}
                        onCancel={() => setAddToFavorite(null)}
                    />
                )}

                {confirmDeleteFolder && (
                    <ConfirmModal
                        title={`删除收藏夹 "${confirmDeleteFolder.folderName}"`}
                        message={
                            confirmDeleteFolder.hasChildren 
                                ? `此收藏夹包含子文件夹。是否删除所有内容？`
                                : `确定要删除此收藏夹吗？此操作不可撤销。`
                        }
                        onConfirm={() => confirmDeleteFolderAction(false)}
                        onCancel={() => setConfirmDeleteFolder(null)}
                    />
                )}
            </main>
        </div>
    );
}

export default App;
