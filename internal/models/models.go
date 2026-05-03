package models

type SourceType string

const (
	SourceTypeWinget  SourceType = "winget"
	SourceTypeMSStore SourceType = "msstore"
	SourceTypeCustom  SourceType = "custom"
)

type Source struct {
	ID          string     `json:"id"`
	Name        string     `json:"name"`
	Type        SourceType `json:"type"`
	URL         string     `json:"url"`
	Enabled     bool       `json:"enabled"`
	IsBuiltIn   bool       `json:"is_built_in"`
	Description string     `json:"description"`
}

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
	Source      string `json:"source"`
	SourceName  string `json:"source_name"`
}

type InstallStatus struct {
	ID      string `json:"id"`
	Status  string `json:"status"` // "pending", "installing", "completed", "failed"
	Message string `json:"message"`
	Logs    string `json:"logs"`
}
