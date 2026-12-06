import { useState } from 'react';
import { Palette, Sliders } from 'lucide-react';
import { toast } from 'sonner';
import CustomThemeBuilder from '@/components/settings/CustomThemeBuilder';
import ThemePresetGrid from '@/components/settings/ThemePresetGrid';
import { Card } from '@/components/ui/card';
import type { TypingThemePalette } from '@/constants/themes';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';

const SettingsPage = () => {
  const { isAuthenticated } = useAuth();
  const {
    themeId,
    theme,
    allThemes,
    raceIndicatorMode,
    preferences,
    setThemeId,
    setRaceIndicatorMode,
    updatePreferences,
    saveCustomTheme,
    deleteCustomTheme,
  } = usePreferences();

  const [editingTheme, setEditingTheme] = useState<TypingThemePalette | null>(null);

  return (
    <main className="mx-auto w-full max-w-[1160px] space-y-8 px-6 py-8 sm:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-[var(--tp-text)] sm:text-3xl">
            <Sliders className="h-7 w-7 text-[var(--tp-accent)]" aria-hidden="true" />
            Settings & Themes
          </h1>
          <p className="mt-1 text-sm text-[var(--tp-subtext)]">
            {isAuthenticated
              ? 'Synced automatically to your TypePitStop account.'
              : 'Saved locally in your browser. Sign in to sync settings and custom themes across devices.'}
          </p>
        </div>
      </div>

      {/* Typing Telemetry & Behavior */}
      <Card className="space-y-6">
        <h2 className="text-lg font-bold text-[var(--tp-text)]">Typing Experience</h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-center justify-between rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
            <div>
              <p className="text-sm font-semibold text-[var(--tp-text)]">Live WPM</p>
              <p className="text-xs text-[var(--tp-subtext)]">
                Show real-time WPM above the passage while typing
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.showLiveWpm}
              onClick={() => updatePreferences({ showLiveWpm: !preferences.showLiveWpm })}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                preferences.showLiveWpm
                  ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
                  : 'bg-[var(--tp-bg-subtle)] text-[var(--tp-subtext)]'
              }`}
            >
              {preferences.showLiveWpm ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
            <div>
              <p className="text-sm font-semibold text-[var(--tp-text)]">Live Accuracy</p>
              <p className="text-xs text-[var(--tp-subtext)]">
                Show real-time accuracy percentage while typing
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.showLiveAccuracy}
              onClick={() =>
                updatePreferences({ showLiveAccuracy: !preferences.showLiveAccuracy })
              }
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                preferences.showLiveAccuracy
                  ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
                  : 'bg-[var(--tp-bg-subtle)] text-[var(--tp-subtext)]'
              }`}
            >
              {preferences.showLiveAccuracy ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
            <div>
              <p className="text-sm font-semibold text-[var(--tp-text)]">Focus Mode Dimming</p>
              <p className="text-xs text-[var(--tp-subtext)]">
                Fade navbar, mode bar, and footer while actively typing
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.focusDimming}
              onClick={() => updatePreferences({ focusDimming: !preferences.focusDimming })}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                preferences.focusDimming
                  ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
                  : 'bg-[var(--tp-bg-subtle)] text-[var(--tp-subtext)]'
              }`}
            >
              {preferences.focusDimming ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
            <div>
              <p className="text-sm font-semibold text-[var(--tp-text)]">Default Race Indicator</p>
              <p className="text-xs text-[var(--tp-subtext)]">
                In-Words player carets or Pit-Lane percentage bar
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[var(--tp-bg-subtle)] p-1">
              {(['words', 'percentage'] as const).map((modeOption) => (
                <button
                  key={modeOption}
                  type="button"
                  onClick={() => setRaceIndicatorMode(modeOption)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    raceIndicatorMode === modeOption
                      ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
                      : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  {modeOption === 'words' ? 'In-Words' : 'Percentage'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
            <p className="text-sm font-semibold text-[var(--tp-text)]">Smooth Caret Glide</p>
            <div className="flex flex-wrap gap-2">
              {(['off', 'slow', 'medium', 'fast'] as const).map((speedOption) => (
                <button
                  key={speedOption}
                  type="button"
                  onClick={() => updatePreferences({ smoothCaret: speedOption })}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                    preferences.smoothCaret === speedOption
                      ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
                      : 'bg-[var(--tp-bg-subtle)] text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  {speedOption}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
            <p className="text-sm font-semibold text-[var(--tp-text)]">Caret Style</p>
            <div className="flex flex-wrap gap-2">
              {(['line', 'block', 'underline'] as const).map((styleOption) => (
                <button
                  key={styleOption}
                  type="button"
                  onClick={() => updatePreferences({ caretStyle: styleOption })}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                    preferences.caretStyle === styleOption
                      ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
                      : 'bg-[var(--tp-bg-subtle)] text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  {styleOption}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Theme Presets & Custom Theme Studio */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-[var(--tp-accent)]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[var(--tp-text)]">Themes</h2>
        </div>

        <ThemePresetGrid
          themes={allThemes}
          activeThemeId={themeId}
          onSelectTheme={setThemeId}
          onEditCustomTheme={(selected) => setEditingTheme(selected)}
          onDeleteCustomTheme={async (targetId) => {
            await deleteCustomTheme(targetId);
            if (editingTheme?.id === targetId) {
              setEditingTheme(null);
            }
            toast.success('Custom theme deleted');
          }}
        />
      </section>

      <CustomThemeBuilder
        baseTheme={theme}
        editingTheme={editingTheme}
        onSaveTheme={async (payload) => {
          await saveCustomTheme(payload);
          setEditingTheme(null);
        }}
        onCancelEdit={() => setEditingTheme(null)}
      />
    </main>
  );
};

export default SettingsPage;

