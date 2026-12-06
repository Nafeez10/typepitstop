import { cn } from '@/lib/utils';
import type { ColorFormat } from '@/utils/colorMath';

export const FORMAT_ORDER: readonly ColorFormat[] = ['hex', 'rgb', 'hsl'];
export const DEFAULT_COLOR_HEX = '#3b82f6';
export const PANEL_WIDTH_PX = 268;
export const VIEWPORT_PADDING_PX = 12;
export const POPOVER_OFFSET_PX = 8;

export const CHECKERBOARD_BACKGROUND =
  'repeating-conic-gradient(color-mix(in srgb, var(--tp-text) 24%, transparent) 0% 25%, transparent 0% 50%) 50% / 8px 8px, var(--tp-bg)';

export const THUMB_RING_CLASS = cn(
  'pointer-events-none absolute block rounded-full border-2 border-white',
  'shadow-[0_0_0_1px_rgba(0,0,0,0.45),0_1px_4px_rgba(0,0,0,0.45)]',
);

export const FOCUS_RING_CLASS = cn(
  'outline-none focus-visible:ring-2 focus-visible:ring-[var(--tp-accent)]',
  'focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tp-bg-subtle)]',
);

export const FIELD_SHELL_CLASS = cn(
  'flex h-8 w-full items-center rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg)]',
  'transition-[border-color,box-shadow] duration-150 ease-out',
  'hover:border-[var(--tp-subtext)] focus-within:border-[var(--tp-accent)]',
  'motion-reduce:transition-none',
);

export const FIELD_INPUT_CLASS = cn(
  'h-full w-full bg-transparent text-center font-mono-typing text-xs font-medium tabular-nums',
  'text-[var(--tp-text)] outline-none',
  '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
  'disabled:cursor-not-allowed',
);

