import { useState } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import type { TypingThemePalette } from '@/constants/themes';
import ConfirmDialog from '@/components/ui/confirm-dialog';

interface Props {
  themes: TypingThemePalette[];
  activeThemeId: string;
  onSelectTheme: (themeId: string) => void;
  onEditCustomTheme: (theme: TypingThemePalette) => void;
  onDeleteCustomTheme: (themeId: string) => Promise<void>;
}

const ThemePresetGrid = ({
  themes,
  activeThemeId,
  onSelectTheme,
  onEditCustomTheme,
  onDeleteCustomTheme,
}: Props) => {
  const [pendingDeleteTheme, setPendingDeleteTheme] = useState<TypingThemePalette | null>(null);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {themes.map((themeItem) => {
          const isActive = themeItem.id === activeThemeId;

          return (
            <div
              key={themeItem.id}
              style={{
                backgroundColor: themeItem.bg,
                borderColor: isActive ? themeItem.accent : themeItem.border,
              }}
              className="flex items-center justify-between rounded-xl border p-3 transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectTheme(themeItem.id)}
                className="flex flex-1 items-center gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-1">
                  <span
                    style={{ backgroundColor: themeItem.accent }}
                    className="h-3.5 w-3.5 rounded-full"
                  />
                  <span
                    style={{ backgroundColor: themeItem.text }}
                    className="h-3.5 w-3.5 rounded-full"
                  />
                  <span
                    style={{ backgroundColor: themeItem.subText }}
                    className="h-3.5 w-3.5 rounded-full"
                  />
                  <span
                    style={{ backgroundColor: themeItem.error }}
                    className="h-3.5 w-3.5 rounded-full"
                  />
                  <span
                    style={{ backgroundColor: themeItem.logo }}
                    title="Logo color"
                    className="h-3.5 w-3.5 rounded-full border border-[var(--tp-border)]"
                  />
                </div>
                <span
                  style={{ color: themeItem.text }}
                  className="truncate text-sm font-semibold"
                >
                  {themeItem.label}
                </span>
                {isActive && (
                  <Check
                    style={{ color: themeItem.accent }}
                    className="h-4 w-4 shrink-0"
                    aria-label="Active theme"
                  />
                )}
              </button>

              {themeItem.isCustom && (
                <div className="ml-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditCustomTheme(themeItem)}
                    aria-label={`Edit ${themeItem.label}`}
                    style={{ color: themeItem.subText }}
                    className="rounded p-1 hover:opacity-80 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteTheme(themeItem)}
                    aria-label={`Delete ${themeItem.label}`}
                    style={{ color: themeItem.error }}
                    className="rounded p-1 hover:opacity-80 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteTheme)}
        title={`Delete "${pendingDeleteTheme?.label ?? ''}"?`}
        description="This custom theme will be permanently removed. If it is currently active, your theme will reset to Stealth."
        confirmLabel="Delete Theme"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (pendingDeleteTheme) {
            void onDeleteCustomTheme(pendingDeleteTheme.id);
          }
          setPendingDeleteTheme(null);
        }}
        onCancel={() => setPendingDeleteTheme(null)}
      />
    </div>
  );
};

export default ThemePresetGrid;

