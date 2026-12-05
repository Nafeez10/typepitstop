import { z } from 'zod';

export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const customThemePaletteSchema = z.object({
  bg: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  bgSubtle: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  text: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  subText: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  accent: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  accentText: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  error: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  border: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
  logo: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format'),
});

export const customThemeFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Theme name must be at least 2 characters')
    .max(32, 'Theme name must be at most 32 characters'),
  palette: customThemePaletteSchema,
});

export const customThemeImportSchema = z
  .object({
    name: customThemeFormSchema.shape.name,
    palette: customThemePaletteSchema.extend({
      logo: z.string().regex(HEX_COLOR_REGEX, 'Use #RRGGBB hex format').optional(),
    }),
  })
  .transform((payload) => ({
    name: payload.name,
    palette: {
      ...payload.palette,
      logo: payload.palette.logo ?? payload.palette.accent,
    },
  }));

export const storedCustomThemeSchema = z
  .object({
    id: z.string().min(1).max(64),
    label: z.string().min(2).max(32),
    bg: z.string().regex(HEX_COLOR_REGEX),
    bgSubtle: z.string().regex(HEX_COLOR_REGEX),
    text: z.string().regex(HEX_COLOR_REGEX),
    subText: z.string().regex(HEX_COLOR_REGEX),
    accent: z.string().regex(HEX_COLOR_REGEX),
    accentText: z.string().regex(HEX_COLOR_REGEX),
    error: z.string().regex(HEX_COLOR_REGEX),
    border: z.string().regex(HEX_COLOR_REGEX),
    logo: z.string().regex(HEX_COLOR_REGEX).optional(),
    isDark: z.boolean(),
    isCustom: z.literal(true).optional(),
    guestOwned: z.boolean().optional(),
  })
  .transform((item) => ({
    ...item,
    logo: item.logo ?? item.accent,
  }));

export const storedSettingsSchema = z.object({
  showLiveWpm: z.boolean().default(false),
  showLiveAccuracy: z.boolean().default(false),
  smoothCaret: z.enum(['off', 'slow', 'medium', 'fast']).default('medium'),
  caretStyle: z.enum(['line', 'block', 'underline']).default('line'),
  focusDimming: z.boolean().default(true),
  raceTrackPosition: z.enum(['top', 'bottom']).default('top'),
});

export type CustomThemeFormValues = z.infer<typeof customThemeFormSchema>;
export type StoredCustomTheme = z.infer<typeof storedCustomThemeSchema>;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const safeJsonParse = (rawJson: string, maxLengthBytes = 4096): unknown => {
  if (rawJson.length > maxLengthBytes) {
    throw new Error('JSON payload exceeds 4KB safety limit');
  }
  return JSON.parse(rawJson, (key, value) => {
    if (FORBIDDEN_KEYS.has(key)) {
      return undefined;
    }
    return value;
  });
};

const hexChannelToLinear = (channelByte: number): number => {
  const srgb = channelByte / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
};

export const computeRelativeLuminance = (hexColor: string): number => {
  if (!HEX_COLOR_REGEX.test(hexColor)) {
    return 0;
  }
  const red = parseInt(hexColor.slice(1, 3), 16);
  const green = parseInt(hexColor.slice(3, 5), 16);
  const blue = parseInt(hexColor.slice(5, 7), 16);
  return (
    0.2126 * hexChannelToLinear(red) +
    0.7152 * hexChannelToLinear(green) +
    0.0722 * hexChannelToLinear(blue)
  );
};

export const computeContrastRatio = (firstHex: string, secondHex: string): number => {
  const lumOne = computeRelativeLuminance(firstHex);
  const lumTwo = computeRelativeLuminance(secondHex);
  const lighter = Math.max(lumOne, lumTwo);
  const darker = Math.min(lumOne, lumTwo);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
};

export const isDarkHexColor = (hexColor: string): boolean =>
  computeRelativeLuminance(hexColor) < 0.25;

