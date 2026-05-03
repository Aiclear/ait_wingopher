package models

type AppData struct {
	ID          string `json:"id"`
	Category    string `json:"category"`
	Choco       string `json:"choco"`
	Content     string `json:"content"`
	Description string `json:"description"`
	Link        string `json:"link"`
	Winget      string `json:"winget"`
	Foss        bool   `json:"foss"`
	IsSystemApp bool   `json:"is_system_app"`
}

type InstallStatus struct {
	ID      string `json:"id"`
	Status  string `json:"status"` // "pending", "installing", "completed", "failed"
	Message string `json:"message"`
	Logs    string `json:"logs"`
}

type FavoriteFolder struct {
	ID          string         `json:"id"`
	Name        string         `json:"name"`
	ParentID    string         `json:"parent_id"`
	Order       int            `json:"order"`
	Description string         `json:"description"`
	CreatedAt   int64          `json:"created_at"`
	UpdatedAt   int64          `json:"updated_at"`
}

type FavoriteItem struct {
	ID             string `json:"id"`
	FolderID       string `json:"folder_id"`
	AppID          string `json:"app_id"`
	InstallDir     string `json:"install_dir"`
	CustomArgs     string `json:"custom_args"`
	Order          int    `json:"order"`
	IncludeInBatch bool   `json:"include_in_batch"`
}

type FavoriteWithItems struct {
	Folder FavoriteFolder   `json:"folder"`
	Items  []FavoriteItem   `json:"items"`
}

type InstallWithOptions struct {
	AppID      string `json:"app_id"`
	InstallDir string `json:"install_dir"`
	CustomArgs string `json:"custom_args"`
}
