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
	Status  string `json:"status"`
	Message string `json:"message"`
	Logs    string `json:"logs"`
}

type AppVersion struct {
	Version  string `json:"version"`
	IsLatest bool   `json:"isLatest"`
	Source   string `json:"source"`
}

type ConflictCheckResult struct {
	HasConflict     bool     `json:"hasConflict"`
	ConflictType    string   `json:"conflictType"`
	Message         string   `json:"message"`
	ConflictingApps []string `json:"conflictingApps,omitempty"`
	InstalledVersion string  `json:"installedVersion,omitempty"`
	AvailableVersion string  `json:"availableVersion,omitempty"`
}
