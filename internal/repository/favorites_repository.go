package repository

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"time"
	"wingopher/internal/models"

	"github.com/google/uuid"
)

type FavoritesData struct {
	Folders map[string]models.FavoriteFolder `json:"folders"`
	Items   map[string]models.FavoriteItem   `json:"items"`
}

type FavoritesRepository interface {
	GetAllFolders() []models.FavoriteFolder
	GetFolderByID(id string) (models.FavoriteFolder, bool)
	GetFoldersByParent(parentID string) []models.FavoriteFolder
	CreateFolder(name, parentID, description string) (models.FavoriteFolder, error)
	UpdateFolder(id, name, description string) (models.FavoriteFolder, error)
	DeleteFolder(id string, recursive bool) error
	MoveFolder(id, newParentID string) error
	ReorderFolders(ids []string) error

	GetAllItems() []models.FavoriteItem
	GetItemsByFolder(folderID string) []models.FavoriteItem
	AddItem(folderID, appID, installDir, customArgs string) (models.FavoriteItem, error)
	UpdateItem(id, installDir, customArgs string, includeInBatch bool) (models.FavoriteItem, error)
	RemoveItem(id string) error
	MoveItem(id, newFolderID string) error
	ReorderItems(folderID string, ids []string) error

	GetAllWithItems() []models.FavoriteWithItems
	Save() error
}

type JSONFavoritesRepository struct {
	dataPath string
	data     *FavoritesData
}

func NewJSONFavoritesRepository() (*JSONFavoritesRepository, error) {
	dataDir, err := getAppDataDir()
	if err != nil {
		return nil, fmt.Errorf("failed to get app data dir: %w", err)
	}

	dataPath := filepath.Join(dataDir, "favorites.json")

	repo := &JSONFavoritesRepository{
		dataPath: dataPath,
		data: &FavoritesData{
			Folders: make(map[string]models.FavoriteFolder),
			Items:   make(map[string]models.FavoriteItem),
		},
	}

	if err := repo.load(); err != nil {
		if !os.IsNotExist(err) {
			return nil, fmt.Errorf("failed to load favorites: %w", err)
		}
		if err := repo.createDefaultFolders(); err != nil {
			return nil, fmt.Errorf("failed to create default folders: %w", err)
		}
	}

	return repo, nil
}

func getAppDataDir() (string, error) {
	appData := os.Getenv("APPDATA")
	if appData == "" {
		home, err := os.UserHomeDir()
		if err != nil {
			return "", err
		}
		appData = filepath.Join(home, "AppData", "Roaming")
	}

	dataDir := filepath.Join(appData, "WinGopher")
	if err := os.MkdirAll(dataDir, 0755); err != nil {
		return "", err
	}

	return dataDir, nil
}

func (r *JSONFavoritesRepository) load() error {
	data, err := os.ReadFile(r.dataPath)
	if err != nil {
		return err
	}

	var loaded FavoritesData
	if err := json.Unmarshal(data, &loaded); err != nil {
		return err
	}

	if loaded.Folders == nil {
		loaded.Folders = make(map[string]models.FavoriteFolder)
	}
	if loaded.Items == nil {
		loaded.Items = make(map[string]models.FavoriteItem)
	}

	r.data = &loaded
	return nil
}

func (r *JSONFavoritesRepository) Save() error {
	data, err := json.MarshalIndent(r.data, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(r.dataPath, data, 0644)
}

func (r *JSONFavoritesRepository) createDefaultFolders() error {
	now := time.Now().Unix()

	defaultFolders := []models.FavoriteFolder{
		{
			ID:          "default-work",
			Name:        "工作常用",
			ParentID:    "",
			Order:       0,
			Description: "工作环境常用软件",
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          "default-personal",
			Name:        "个人娱乐",
			ParentID:    "",
			Order:       1,
			Description: "个人娱乐常用软件",
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          "default-dev",
			Name:        "开发工具",
			ParentID:    "",
			Order:       2,
			Description: "开发环境工具",
			CreatedAt:   now,
			UpdatedAt:   now,
		},
	}

	for _, folder := range defaultFolders {
		r.data.Folders[folder.ID] = folder
	}

	return r.Save()
}

func (r *JSONFavoritesRepository) GetAllFolders() []models.FavoriteFolder {
	folders := make([]models.FavoriteFolder, 0, len(r.data.Folders))
	for _, folder := range r.data.Folders {
		folders = append(folders, folder)
	}
	return sortFoldersByOrder(folders)
}

func (r *JSONFavoritesRepository) GetFolderByID(id string) (models.FavoriteFolder, bool) {
	folder, ok := r.data.Folders[id]
	return folder, ok
}

func (r *JSONFavoritesRepository) GetFoldersByParent(parentID string) []models.FavoriteFolder {
	folders := make([]models.FavoriteFolder, 0)
	for _, folder := range r.data.Folders {
		if folder.ParentID == parentID {
			folders = append(folders, folder)
		}
	}
	return sortFoldersByOrder(folders)
}

func (r *JSONFavoritesRepository) CreateFolder(name, parentID, description string) (models.FavoriteFolder, error) {
	if parentID != "" {
		if _, ok := r.data.Folders[parentID]; !ok {
			return models.FavoriteFolder{}, fmt.Errorf("parent folder not found")
		}
	}

	siblings := r.GetFoldersByParent(parentID)
	newOrder := 0
	if len(siblings) > 0 {
		newOrder = siblings[len(siblings)-1].Order + 1
	}

	now := time.Now().Unix()
	folder := models.FavoriteFolder{
		ID:          uuid.New().String(),
		Name:        name,
		ParentID:    parentID,
		Order:       newOrder,
		Description: description,
		CreatedAt:   now,
		UpdatedAt:   now,
	}

	r.data.Folders[folder.ID] = folder
	if err := r.Save(); err != nil {
		return models.FavoriteFolder{}, err
	}

	return folder, nil
}

func (r *JSONFavoritesRepository) UpdateFolder(id, name, description string) (models.FavoriteFolder, error) {
	folder, ok := r.data.Folders[id]
	if !ok {
		return models.FavoriteFolder{}, fmt.Errorf("folder not found")
	}

	folder.Name = name
	folder.Description = description
	folder.UpdatedAt = time.Now().Unix()

	r.data.Folders[id] = folder
	if err := r.Save(); err != nil {
		return models.FavoriteFolder{}, err
	}

	return folder, nil
}

func (r *JSONFavoritesRepository) DeleteFolder(id string, recursive bool) error {
	folder, ok := r.data.Folders[id]
	if !ok {
		return fmt.Errorf("folder not found")
	}

	children := r.GetFoldersByParent(id)
	if len(children) > 0 && !recursive {
		return fmt.Errorf("folder has children, use recursive delete")
	}

	if recursive {
		r.deleteFolderRecursive(id)
	} else {
		for _, item := range r.GetItemsByFolder(id) {
			delete(r.data.Items, item.ID)
		}
		delete(r.data.Folders, id)
	}

	if err := r.Save(); err != nil {
		return err
	}

	_ = folder
	return nil
}

func (r *JSONFavoritesRepository) deleteFolderRecursive(id string) {
	children := r.GetFoldersByParent(id)
	for _, child := range children {
		r.deleteFolderRecursive(child.ID)
	}

	for _, item := range r.GetItemsByFolder(id) {
		delete(r.data.Items, item.ID)
	}

	delete(r.data.Folders, id)
}

func (r *JSONFavoritesRepository) MoveFolder(id, newParentID string) error {
	folder, ok := r.data.Folders[id]
	if !ok {
		return fmt.Errorf("folder not found")
	}

	if newParentID != "" {
		if _, parentOk := r.data.Folders[newParentID]; !parentOk {
			return fmt.Errorf("new parent folder not found")
		}

		if r.isDescendant(newParentID, id) {
			return fmt.Errorf("cannot move folder into its descendant")
		}
	}

	folder.ParentID = newParentID
	folder.UpdatedAt = time.Now().Unix()

	siblings := r.GetFoldersByParent(newParentID)
	newOrder := 0
	if len(siblings) > 0 {
		newOrder = siblings[len(siblings)-1].Order + 1
	}
	folder.Order = newOrder

	r.data.Folders[id] = folder
	return r.Save()
}

func (r *JSONFavoritesRepository) isDescendant(targetID, ancestorID string) bool {
	folder, ok := r.data.Folders[targetID]
	if !ok {
		return false
	}

	if folder.ParentID == ancestorID {
		return true
	}

	if folder.ParentID != "" {
		return r.isDescendant(folder.ParentID, ancestorID)
	}

	return false
}

func (r *JSONFavoritesRepository) ReorderFolders(ids []string) error {
	for i, id := range ids {
		if folder, ok := r.data.Folders[id]; ok {
			folder.Order = i
			r.data.Folders[id] = folder
		}
	}
	return r.Save()
}

func (r *JSONFavoritesRepository) GetAllItems() []models.FavoriteItem {
	items := make([]models.FavoriteItem, 0, len(r.data.Items))
	for _, item := range r.data.Items {
		items = append(items, item)
	}
	return sortItemsByOrder(items)
}

func (r *JSONFavoritesRepository) GetItemsByFolder(folderID string) []models.FavoriteItem {
	items := make([]models.FavoriteItem, 0)
	for _, item := range r.data.Items {
		if item.FolderID == folderID {
			items = append(items, item)
		}
	}
	return sortItemsByOrder(items)
}

func (r *JSONFavoritesRepository) AddItem(folderID, appID, installDir, customArgs string) (models.FavoriteItem, error) {
	if _, ok := r.data.Folders[folderID]; !ok {
		return models.FavoriteItem{}, fmt.Errorf("folder not found")
	}

	for _, item := range r.GetItemsByFolder(folderID) {
		if item.AppID == appID {
			return models.FavoriteItem{}, fmt.Errorf("app already exists in this folder")
		}
	}

	siblings := r.GetItemsByFolder(folderID)
	newOrder := 0
	if len(siblings) > 0 {
		newOrder = siblings[len(siblings)-1].Order + 1
	}

	item := models.FavoriteItem{
		ID:             uuid.New().String(),
		FolderID:       folderID,
		AppID:          appID,
		InstallDir:     installDir,
		CustomArgs:     customArgs,
		Order:          newOrder,
		IncludeInBatch: true,
	}

	r.data.Items[item.ID] = item
	if err := r.Save(); err != nil {
		return models.FavoriteItem{}, err
	}

	return item, nil
}

func (r *JSONFavoritesRepository) UpdateItem(id, installDir, customArgs string, includeInBatch bool) (models.FavoriteItem, error) {
	item, ok := r.data.Items[id]
	if !ok {
		return models.FavoriteItem{}, fmt.Errorf("item not found")
	}

	item.InstallDir = installDir
	item.CustomArgs = customArgs
	item.IncludeInBatch = includeInBatch

	r.data.Items[id] = item
	if err := r.Save(); err != nil {
		return models.FavoriteItem{}, err
	}

	return item, nil
}

func (r *JSONFavoritesRepository) RemoveItem(id string) error {
	if _, ok := r.data.Items[id]; !ok {
		return fmt.Errorf("item not found")
	}

	delete(r.data.Items, id)
	return r.Save()
}

func (r *JSONFavoritesRepository) MoveItem(id, newFolderID string) error {
	item, ok := r.data.Items[id]
	if !ok {
		return fmt.Errorf("item not found")
	}

	if _, folderOk := r.data.Folders[newFolderID]; !folderOk {
		return fmt.Errorf("target folder not found")
	}

	for _, existing := range r.GetItemsByFolder(newFolderID) {
		if existing.AppID == item.AppID {
			return fmt.Errorf("app already exists in target folder")
		}
	}

	item.FolderID = newFolderID

	siblings := r.GetItemsByFolder(newFolderID)
	newOrder := 0
	if len(siblings) > 0 {
		newOrder = siblings[len(siblings)-1].Order + 1
	}
	item.Order = newOrder

	r.data.Items[id] = item
	return r.Save()
}

func (r *JSONFavoritesRepository) ReorderItems(folderID string, ids []string) error {
	for i, id := range ids {
		if item, ok := r.data.Items[id]; ok && item.FolderID == folderID {
			item.Order = i
			r.data.Items[id] = item
		}
	}
	return r.Save()
}

func (r *JSONFavoritesRepository) GetAllWithItems() []models.FavoriteWithItems {
	rootFolders := r.GetFoldersByParent("")
	result := make([]models.FavoriteWithItems, 0)

	for _, folder := range rootFolders {
		result = append(result, r.buildFolderTree(folder)...)
	}

	return result
}

func (r *JSONFavoritesRepository) buildFolderTree(folder models.FavoriteFolder) []models.FavoriteWithItems {
	result := []models.FavoriteWithItems{
		{
			Folder: folder,
			Items:  r.GetItemsByFolder(folder.ID),
		},
	}

	children := r.GetFoldersByParent(folder.ID)
	for _, child := range children {
		result = append(result, r.buildFolderTree(child)...)
	}

	return result
}

func sortFoldersByOrder(folders []models.FavoriteFolder) []models.FavoriteFolder {
	for i := 0; i < len(folders); i++ {
		for j := i + 1; j < len(folders); j++ {
			if folders[i].Order > folders[j].Order {
				folders[i], folders[j] = folders[j], folders[i]
			}
		}
	}
	return folders
}

func sortItemsByOrder(items []models.FavoriteItem) []models.FavoriteItem {
	for i := 0; i < len(items); i++ {
		for j := i + 1; j < len(items); j++ {
			if items[i].Order > items[j].Order {
				items[i], items[j] = items[j], items[i]
			}
		}
	}
	return items
}
