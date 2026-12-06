import type { ReactNode } from 'react';

export interface GlideSelectOption {
  value: string;
  label: ReactNode;
  tag?: string;
  textValue?: string;
}

export type GlideSelectSize = 'sm' | 'md' | 'lg';
export type GlideSelectPhase = 'closed' | 'open' | 'closing';
export type GlideSelectPlacement = 'top' | 'bottom';
export type GlideSelectAlign = 'left' | 'right';

export interface GlideSelectSizeMetrics {
  chip: number;
  row: number;
  font: number;
}

export interface ScrubSession {
  pointerId: number;
  top: number;
}

export interface GlideSelectProps {
  id?: string;
  options?: readonly (string | GlideSelectOption)[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, option: GlideSelectOption) => void;
  placeholder?: string;
  showTags?: boolean;
  accentColor?: string;
  surfaceColor?: string;
  highlightColor?: string;
  textColor?: string;
  size?: GlideSelectSize;
  radius?: number;
  menuWidth?: number;
  placement?: GlideSelectPlacement;
  align?: GlideSelectAlign;
  popDuration?: number;
  glideDuration?: number;
  rememberPosition?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

