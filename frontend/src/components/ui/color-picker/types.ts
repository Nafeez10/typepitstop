import type { ReactNode } from 'react';
import type { ColorFormat } from '@/utils/colorMath';

export type PopoverSide = 'top' | 'right' | 'bottom' | 'left';
export type PopoverAlign = 'start' | 'center' | 'end';

export interface PopoverCoordinates {
  top: number;
  left: number;
}

export interface ColorPickerPanelProps {
  /** Controlled color as a hex string (`#rrggbb` or `#rrggbbaa`). */
  value?: string;
  /** Initial color when uncontrolled. */
  defaultValue?: string;
  /** Fires on every committed change with a hex string. */
  onChange?: (hex: string) => void;
  /** Initial format shown in the fields row. */
  format?: ColorFormat;
  /** Adds the opacity rail and emits 8-digit hex below full opacity. */
  alpha?: boolean;
  /** Shows the eyedropper button where the browser supports it. */
  eyedropper?: boolean;
  /** Preset hex swatches rendered under the fields. */
  swatches?: readonly string[];
  /** Disables every control. */
  disabled?: boolean;
  className?: string;
}

export interface ColorPickerProps extends ColorPickerPanelProps {
  /** Controlled open state of the popover. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Preferred side for the floating panel. */
  side?: PopoverSide;
  align?: PopoverAlign;
  /** Hides the hex label inside the default trigger button. */
  showValue?: boolean;
  /** Accessible label applied to the default trigger button. */
  ariaLabel?: string;
  /** Optional custom trigger node replacing the default swatch button. */
  children?: ReactNode;
}

