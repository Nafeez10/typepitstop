import { useEffect, useId, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Check, ClipboardPaste, Copy } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import BrandLogo from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ColorPicker } from '@/components/ui/color-picker';
import { Input } from '@/components/ui/input';
import InputContainer from '@/components/ui/InputContainer';
import {
  LoadingButton,
  submitWithValidation,
  useAsyncAction,
} from '@/components/ui/loading-button';
import type { TypingThemePalette } from '@/constants/themes';
import {
  computeContrastRatio,
  customThemeFormSchema,
  customThemeImportSchema,
  HEX_COLOR_REGEX,
  safeJsonParse,
  type CustomThemeFormValues,
} from '@/schemas/theme';

interface Props {
  baseTheme: TypingThemePalette;
  editingTheme: TypingThemePalette | null;
  onSaveTheme: (payload: {
    id?: string;
    name: string;
    palette: CustomThemeFormValues['palette'];
  }) => Promise<void>;
  onCancelEdit: () => void;
}

const COLOR_FIELD_METADATA: Array<{
  key: keyof CustomThemeFormValues['palette'];
  label: string;
  description: string;
}> = [
  { key: 'bg', label: 'Background', description: 'Main canvas background' },
  { key: 'bgSubtle', label: 'Surface / Pills', description: 'Mode pills, cards, dialogs' },
  { key: 'text', label: 'Primary / Typed', description: 'Correctly typed letters & titles' },
  { key: 'subText', label: 'Sub / Untyped', description: 'Upcoming words & secondary hints' },
  { key: 'accent', label: 'Accent / Caret', description: 'Gliding caret & active controls' },
  { key: 'accentText', label: 'Accent Text', description: 'Text inside accent buttons' },
  { key: 'error', label: 'Error', description: 'Mistyped letters & validation alerts' },
  { key: 'border', label: 'Border', description: 'Subtle dividers & card borders' },
  { key: 'logo', label: 'Logo', description: 'Single-color SVG header logo' },
];

const CUSTOM_THEME_SWATCHES = [
  '#000000',
  '#0e1012',
  '#1a1d20',
  '#5e676e',
  '#9aa4ac',
  '#d1d1d1',
  '#ffffff',
  '#e2b714',
  '#ca4754',
  '#38bdf8',
  '#4ade80',
  '#ff79c6',
] as const;

const toPaletteValues = (theme: TypingThemePalette): CustomThemeFormValues['palette'] => ({
  bg: theme.bg,
  bgSubtle: theme.bgSubtle,
  text: theme.text,
  subText: theme.subText,
  accent: theme.accent,
  accentText: theme.accentText,
  error: theme.error,
  border: theme.border,
  logo: theme.logo,
});

const CustomThemeBuilder = ({
  baseTheme,
  editingTheme,
  onSaveTheme,
  onCancelEdit,
}: Props) => {
  const nameErrorId = useId();
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CustomThemeFormValues>({
    resolver: zodResolver(customThemeFormSchema),
    mode: 'onTouched',
    defaultValues: {
      name: editingTheme ? editingTheme.label : `${baseTheme.label} Custom`,
      palette: toPaletteValues(editingTheme ?? baseTheme),
    },
  });

  useEffect(() => {
    reset({
      name: editingTheme ? editingTheme.label : `${baseTheme.label} Custom`,
      palette: toPaletteValues(editingTheme ?? baseTheme),
    });
  }, [baseTheme, editingTheme, reset]);

  const livePalette = watch('palette');

  const contrastWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (computeContrastRatio(livePalette.text, livePalette.bg) < 4.5) {
      warnings.push('Primary text vs background contrast is below 4.5:1');
    }
    if (computeContrastRatio(livePalette.subText, livePalette.bg) < 3.0) {
      warnings.push('Untyped text vs background contrast is below 3.0:1');
    }
    if (computeContrastRatio(livePalette.error, livePalette.bg) < 3.0) {
      warnings.push('Error text vs background contrast is below 3.0:1');
    }
    if (computeContrastRatio(livePalette.accentText, livePalette.accent) < 4.5) {
      warnings.push('Accent button text vs accent contrast is below 4.5:1');
    }
    if (computeContrastRatio(livePalette.logo, livePalette.bg) < 3.0) {
      warnings.push('Logo vs background contrast is below 3.0:1');
    }
    return warnings;
  }, [
    livePalette.accent,
    livePalette.accentText,
    livePalette.bg,
    livePalette.error,
    livePalette.logo,
    livePalette.subText,
    livePalette.text,
  ]);

  const onSubmit = async (values: CustomThemeFormValues) => {
    await onSaveTheme({
      id: editingTheme?.id,
      name: values.name,
      palette: values.palette,
    });
    toast.success(editingTheme ? 'Custom theme updated' : 'Custom theme created and applied');
  };

  const saveThemeAction = useAsyncAction({
    action: () => submitWithValidation(handleSubmit, onSubmit),
  });

  const handleCopyJson = async () => {
    const jsonPayload = JSON.stringify(
      { name: watch('name'), palette: livePalette },
      null,
      2,
    );
    await navigator.clipboard.writeText(jsonPayload);
    toast.success('Theme JSON copied to clipboard');
  };

  const handleApplyPastedJson = () => {
    try {
      const parsed = safeJsonParse(importText.trim());
      const validated = customThemeImportSchema.parse(parsed);
      reset(validated);
      setShowImportBox(false);
      setImportText('');
      toast.success('Applied theme palette to editor');
    } catch {
      toast.error('Invalid theme JSON. Expected { name, palette } with #RRGGBB hex colors.');
    }
  };

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[var(--tp-text)]">
            {editingTheme ? `Editing "${editingTheme.label}"` : 'Create Custom Theme'}
          </h3>
          <p className="text-xs text-[var(--tp-subtext)]">
            Customize colors for every element on screen and preview before saving.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopyJson}>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy JSON
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowImportBox((previous) => !previous)}
          >
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            Paste JSON
          </Button>
        </div>
      </div>

      {showImportBox && (
        <div className="space-y-2 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3">
          <label htmlFor="theme-json-import" className="text-xs font-medium text-[var(--tp-text)]">
            Paste theme JSON
          </label>
          <textarea
            id="theme-json-import"
            rows={4}
            value={importText}
            onChange={(event) => setImportText(event.target.value)}
            placeholder='{"name":"My Theme","palette":{"bg":"#000000",...}}'
            className="w-full rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-2 font-mono-typing text-xs text-[var(--tp-text)] transition-colors focus-visible:border-[var(--tp-accent)] focus-visible:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowImportBox(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleApplyPastedJson}>
              Apply JSON
            </Button>
          </div>
        </div>
      )}

      {/* Live Mini-Arena Preview */}
      <div
        style={{
          backgroundColor: livePalette.bg,
          borderColor: livePalette.border,
        }}
        className="rounded-xl border p-5"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div style={{ color: livePalette.logo }} data-testid="preview-brand-logo">
            <BrandLogo className="h-6 w-auto" label="Preview Typepitstop logo" />
          </div>
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: livePalette.bgSubtle, color: livePalette.subText }}
              className="inline-flex gap-3 rounded-lg px-3 py-1 text-xs"
            >
              <span style={{ color: livePalette.accent }} className="font-semibold">
                words
              </span>
              <span>25</span>
              <span>50</span>
            </div>
            <span
              style={{ backgroundColor: livePalette.accent, color: livePalette.accentText }}
              className="rounded-md px-2.5 py-1 text-xs font-semibold"
            >
              Start Race
            </span>
          </div>
        </div>

        <p className="font-mono-typing text-xl">
          <span style={{ color: livePalette.text }}>smooth typing </span>
          <span style={{ color: livePalette.error }}>fats</span>
          <span
            style={{ backgroundColor: livePalette.accent }}
            className="mx-0.5 inline-block h-5 w-[2.5px] align-middle"
          />
          <span style={{ color: livePalette.subText }}> rhythm focus track</span>
        </p>
      </div>

      {contrastWarnings.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <ul className="list-disc pl-4">
            {contrastWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          saveThemeAction.run();
        }}
        className="space-y-5"
      >
        <InputContainer
          htmlFor="custom-theme-name"
          label="Theme Name"
          required
          errorMessage={errors.name?.message}
          errorId={nameErrorId}
        >
          <Input
            id="custom-theme-name"
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? nameErrorId : undefined}
            {...register('name')}
          />
        </InputContainer>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_FIELD_METADATA.map((field) => {
            const currentHex = livePalette[field.key];
            const safePickerHex = HEX_COLOR_REGEX.test(currentHex) ? currentHex : '#000000';
            const fieldError = errors.palette?.[field.key]?.message;

            return (
              <div
                key={field.key}
                className="flex flex-col gap-1.5 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3"
              >
                <label
                  htmlFor={`color-${field.key}`}
                  className="text-xs font-semibold text-[var(--tp-text)]"
                >
                  {field.label}
                </label>
                <span className="text-[11px] text-[var(--tp-subtext)]">{field.description}</span>

                <div className="mt-1 flex items-center gap-2">
                  <ColorPicker
                    value={safePickerHex}
                    alpha={false}
                    showValue={false}
                    swatches={CUSTOM_THEME_SWATCHES}
                    ariaLabel={`${field.label} color picker`}
                    onChange={(nextHex) =>
                      setValue(`palette.${field.key}`, nextHex, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                  />
                  <Input
                    id={`color-${field.key}`}
                    type="text"
                    spellCheck={false}
                    className="h-9 min-h-9 font-mono-typing text-xs uppercase"
                    aria-invalid={Boolean(fieldError)}
                    {...register(`palette.${field.key}`)}
                  />
                </div>
                {fieldError && (
                  <span className="text-[11px] text-[var(--tp-error)]">{fieldError}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          {editingTheme && (
            <Button variant="secondary" onClick={onCancelEdit}>
              Cancel Edit
            </Button>
          )}
          <LoadingButton
            type="submit"
            status={saveThemeAction.status}
            variant="primary"
            size="md"
            idleIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            pendingLabel="Saving..."
            successLabel="Saved"
            errorLabel="Try again"
          >
            {editingTheme ? 'Update Custom Theme' : 'Save & Apply Theme'}
          </LoadingButton>
        </div>
      </form>
    </Card>
  );
};

export default CustomThemeBuilder;
