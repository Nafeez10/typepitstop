import { PILL_NAV_SIZES, PILL_NAV_THEMES } from './constants';
import type { PillNavSize, PillNavSurface, PillNavTheme } from './types';

export const clampValue = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const computeContrastInk = (color?: string): string | null => {
  const hex = String(color ?? '')
    .trim()
    .replace('#', '');
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
    return null;
  }
  const fullHex =
    hex.length === 3
      ? hex
          .split('')
          .map((digit) => `${digit}${digit}`)
          .join('')
      : hex;

  const linearChannel = (offset: number): number => {
    const normalized = Number.parseInt(fullHex.slice(offset, offset + 2), 16) / 255;
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  };

  const luminance =
    0.2126 * linearChannel(0) + 0.7152 * linearChannel(2) + 0.0722 * linearChannel(4);
  return luminance > 0.36 ? '#121016' : '#ffffff';
};

export const readCssVar = (element: Element, varName: string): number =>
  Number.parseFloat(getComputedStyle(element).getPropertyValue(varName)) || 0;

interface BuildVarsParams {
  theme: PillNavTheme;
  size: PillNavSize;
  surface: PillNavSurface;
  barColor?: string;
  textColor?: string;
  highlightColor?: string;
  highlightTextColor?: string;
}

export const buildPillNavVars = ({
  theme,
  size,
  surface,
  barColor,
  textColor,
  highlightColor,
  highlightTextColor,
}: BuildVarsParams): Record<string, string> => {
  const palette = PILL_NAV_THEMES[theme] ?? PILL_NAV_THEMES.tp;
  const sizeTokens = PILL_NAV_SIZES[size] ?? PILL_NAV_SIZES.md;
  const vars: Record<string, string> = { ...palette, ...sizeTokens };

  if (surface === 'glass') {
    vars['--pn-blur'] = 'blur(20px) saturate(1.6)';
  } else if (surface === 'solid') {
    vars['--pn-surface'] = palette['--pn-solid'] ?? 'var(--tp-bg-subtle)';
    vars['--pn-blur'] = 'none';
  } else if (surface === 'none') {
    vars['--pn-surface'] = 'transparent';
    vars['--pn-shadow'] = 'none';
    vars['--pn-blur'] = 'none';
    vars['--pn-edge'] = 'transparent';
    vars['--pn-rim'] = 'transparent';
  }

  if (barColor) {
    vars['--pn-surface'] = barColor;
    vars['--pn-solid'] = barColor;
  }
  if (textColor) {
    vars['--pn-strong'] = textColor;
    vars['--pn-text'] = `color-mix(in srgb, ${textColor} 64%, transparent)`;
  }
  if (highlightColor) {
    vars['--pn-pill'] = highlightColor;
    vars['--pn-dot'] = highlightColor;
    vars['--pn-pill-shadow'] =
      'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 6px 16px -6px rgba(0, 0, 0, 0.45)';
    vars['--pn-pill-ink'] =
      highlightTextColor ||
      computeContrastInk(highlightColor) ||
      palette['--pn-pill-ink'] ||
      '#121016';
  } else if (highlightTextColor) {
    vars['--pn-pill-ink'] = highlightTextColor;
  }

  return vars;
};

