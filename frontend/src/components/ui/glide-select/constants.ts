import type { GlideSelectOption, GlideSelectSize, GlideSelectSizeMetrics } from './types';

export const GLIDE_SELECT_SIZES: Record<GlideSelectSize, GlideSelectSizeMetrics> = {
  sm: { chip: 28, row: 26, font: 12 },
  md: { chip: 32, row: 30, font: 13 },
  lg: { chip: 44, row: 40, font: 14 },
};

export const LIST_PADDING_PX = 4;
export const ROW_GAP_PX = 1;
export const MENU_GAP_PX = 6;
export const DEFAULT_GLIDE_OPTIONS: readonly (string | GlideSelectOption)[] = [
  'One',
  'Two',
  'Three',
];

