package source

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"wingopher/internal/models"
)

const (
	defaultConfigFileName = "wingopher_sources.json"
)

type Manager struct {
	configPath string
}

func NewManager() *Manager {
	configDir, err := os.UserConfigDir()
	if err != nil {
		slog.Warn("Failed to get user config dir, using current dir", "error", err)
		configDir = "."
	}

	return &Manager{
		configPath: filepath.Join(configDir, "wingopher", defaultConfigFileName),
	}
}

func (m *Manager) ensureConfigDir() error {
	dir := filepath.Dir(m.configPath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return fmt.Errorf("failed to create config directory: %w", err)
	}
	return nil
}

func (m *Manager) LoadSources() ([]models.Source, error) {
	data, err := os.ReadFile(m.configPath)
	if os.IsNotExist(err) {
		return m.getDefaultSources(), nil
	}
	if err != nil {
		return nil, fmt.Errorf("failed to read sources config: %w", err)
	}

	var sources []models.Source
	if err := json.Unmarshal(data, &sources); err != nil {
		slog.Warn("Failed to parse sources config, using defaults", "error", err)
		return m.getDefaultSources(), nil
	}

	return sources, nil
}

func (m *Manager) SaveSources(sources []models.Source) error {
	if err := m.ensureConfigDir(); err != nil {
		return err
	}

	data, err := json.MarshalIndent(sources, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal sources: %w", err)
	}

	if err := os.WriteFile(m.configPath, data, 0644); err != nil {
		return fmt.Errorf("failed to write sources config: %w", err)
	}

	return nil
}

func (m *Manager) getDefaultSources() []models.Source {
	return []models.Source{
		{
			ID:          "winget",
			Name:        "Winget Community Repository",
			Type:        models.SourceTypeWinget,
			URL:         "https://cdn.winget.microsoft.com/cache",
			Enabled:     true,
			IsBuiltIn:   true,
			Description: "Official Microsoft Community Repository for Windows Package Manager",
		},
		{
			ID:          "msstore",
			Name:        "Microsoft Store",
			Type:        models.SourceTypeMSStore,
			URL:         "",
			Enabled:     true,
			IsBuiltIn:   true,
			Description: "Microsoft Store applications",
		},
	}
}

func (m *Manager) GetSystemWingetSources(ctx context.Context) ([]models.Source, error) {
	cmd := exec.CommandContext(ctx, "winget", "source", "list", "--disable-interactivity")
	cmd.SysProcAttr = getSysProcAttr()

	output, err := cmd.CombinedOutput()
	if err != nil {
		return nil, fmt.Errorf("failed to list winget sources: %w", err)
	}

	return m.parseWingetSourceOutput(string(output)), nil
}

func (m *Manager) parseWingetSourceOutput(output string) []models.Source {
	var sources []models.Source
	lines := strings.Split(output, "\n")

	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "-") || strings.Contains(line, "Name") {
			continue
		}

		fields := strings.Fields(line)
		if len(fields) >= 2 {
			name := fields[0]
			sourceType := fields[len(fields)-1]

			var st models.SourceType
			var url string

			switch sourceType {
			case "Microsoft.Winget.Source":
				st = models.SourceTypeWinget
				url = "https://cdn.winget.microsoft.com/cache"
			case "Microsoft.Winget.MSStore":
				st = models.SourceTypeMSStore
			default:
				st = models.SourceTypeCustom
			}

			sources = append(sources, models.Source{
				ID:        strings.ToLower(name),
				Name:      name,
				Type:      st,
				URL:       url,
				Enabled:   true,
				IsBuiltIn: strings.ToLower(name) == "winget" || strings.ToLower(name) == "msstore",
			})
		}
	}

	return sources
}

func (m *Manager) AddSource(ctx context.Context, name string, url string, sourceType models.SourceType) error {
	args := []string{"source", "add", "--name", name, "--arg", url, "--accept-source-agreements", "--disable-interactivity"}

	if sourceType == models.SourceTypeWinget {
		args = append(args, "--type", "Microsoft.PreIndexed.Package")
	}

	cmd := exec.CommandContext(ctx, "winget", args...)
	cmd.SysProcAttr = getSysProcAttr()

	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("failed to add source: %s - %w", string(output), err)
	}

	return nil
}

func (m *Manager) RemoveSource(ctx context.Context, name string) error {
	cmd := exec.CommandContext(ctx, "winget", "source", "remove", "--name", name, "--disable-interactivity")
	cmd.SysProcAttr = getSysProcAttr()

	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("failed to remove source: %s - %w", string(output), err)
	}

	return nil
}

func (m *Manager) UpdateSource(ctx context.Context, name string) error {
	cmd := exec.CommandContext(ctx, "winget", "source", "update", "--name", name, "--disable-interactivity")
	cmd.SysProcAttr = getSysProcAttr()

	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("failed to update source: %s - %w", string(output), err)
	}

	return nil
}

func (m *Manager) ResetSource(ctx context.Context, name string) error {
	cmd := exec.CommandContext(ctx, "winget", "source", "reset", "--name", name, "--disable-interactivity")
	cmd.SysProcAttr = getSysProcAttr()

	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("failed to reset source: %s - %w", string(output), err)
	}

	return nil
}

func (m *Manager) GetEnabledSourceIDs() []string {
	sources, err := m.LoadSources()
	if err != nil {
		return []string{"winget", "msstore"}
	}

	var ids []string
	for _, s := range sources {
		if s.Enabled {
			ids = append(ids, s.ID)
		}
	}
	return ids
}

func (m *Manager) GetSourceByID(id string) (*models.Source, error) {
	sources, err := m.LoadSources()
	if err != nil {
		return nil, err
	}

	for _, s := range sources {
		if strings.EqualFold(s.ID, id) {
			return &s, nil
		}
	}

	return nil, fmt.Errorf("source not found: %s", id)
}
