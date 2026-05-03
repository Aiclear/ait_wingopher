package repository

import (
	"embed"
	"encoding/json"
	"log/slog"
	"sort"
	"strings"
	"wingopher/internal/models"
)

//go:embed apps.json
var appsFS embed.FS

type Repository interface {
	GetAll() []models.AppData
	GetByID(id string) (models.AppData, bool)
	GetBySource(sourceID string) []models.AppData
	GetSources() []string
}

type AppRepository struct {
	apps map[string]models.AppData
}

func NewAppRepository() *AppRepository {
	repo := &AppRepository{
		apps: make(map[string]models.AppData),
	}
	repo.loadApps()
	return repo
}

func (r *AppRepository) loadApps() {
	data, err := appsFS.ReadFile("apps.json")
	if err != nil {
		slog.Error("Failed to read embedded apps.json", "error", err)
		return
	}

	var rawApps map[string]models.AppData
	if err := json.Unmarshal(data, &rawApps); err != nil {
		slog.Error("Failed to parse apps.json", "error", err)
		return
	}

	for id, app := range rawApps {
		app.ID = id
		r.setAppSource(&app)
		r.apps[id] = app
	}
}

func (r *AppRepository) setAppSource(app *models.AppData) {
	if app.Winget == "" || app.Winget == "na" {
		app.Source = "unknown"
		app.SourceName = "Unknown"
		return
	}

	if strings.Contains(app.Winget, ".") {
		app.Source = "winget"
		app.SourceName = "Winget Community Repository"
	} else {
		app.Source = "msstore"
		app.SourceName = "Microsoft Store"
	}
}

func (r *AppRepository) GetAll() []models.AppData {
	result := make([]models.AppData, 0, len(r.apps))
	for _, app := range r.apps {
		result = append(result, app)
	}

	sort.Slice(result, func(i, j int) bool {
		return result[i].ID < result[j].ID
	})

	return result
}

func (r *AppRepository) GetByID(id string) (models.AppData, bool) {
	app, ok := r.apps[id]
	return app, ok
}

func (r *AppRepository) GetBySource(sourceID string) []models.AppData {
	var result []models.AppData
	for _, app := range r.apps {
		if strings.EqualFold(app.Source, sourceID) {
			result = append(result, app)
		}
	}

	sort.Slice(result, func(i, j int) bool {
		return result[i].ID < result[j].ID
	})

	return result
}

func (r *AppRepository) GetSources() []string {
	sourcesMap := make(map[string]bool)
	for _, app := range r.apps {
		if app.Source != "" {
			sourcesMap[app.Source] = true
		}
	}

	sources := make([]string, 0, len(sourcesMap))
	for s := range sourcesMap {
		sources = append(sources, s)
	}

	sort.Strings(sources)
	return sources
}
