import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CustomThemeBuilder from '@/components/settings/CustomThemeBuilder';
import { ColorPicker, ColorPickerPanel } from '@/components/ui/color-picker';
import { TYPING_THEMES } from '@/constants/themes';
import {
  hslToHsva,
  hsvaToHsl,
  hsvaToRgba,
  isLightColor,
  parseHexColor,
  rgbaToHex,
  rgbaToHsva,
} from '@/utils/colorMath';

describe('Color math utilities', () => {
  it('parses short and full hex values and round-trips RGB/HSV/HSL', () => {
    expect(parseHexColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseHexColor('38bdf8')).toEqual({ r: 56, g: 189, b: 248, a: 1 });
    expect(parseHexColor('invalid')).toBeNull();

    const vividBlue = { r: 59, g: 130, b: 246, a: 1 };
    const hsva = rgbaToHsva(vividBlue);
    const backToRgba = hsvaToRgba(hsva);
    expect(Math.abs(backToRgba.r - vividBlue.r)).toBeLessThanOrEqual(1);
    expect(Math.abs(backToRgba.g - vividBlue.g)).toBeLessThanOrEqual(1);
    expect(Math.abs(backToRgba.b - vividBlue.b)).toBeLessThanOrEqual(1);

    const hsl = hsvaToHsl(hsva);
    const fromHsl = hslToHsva(hsl.h, hsl.s, hsl.l, 1);
    expect(rgbaToHex(hsvaToRgba(fromHsl))).toMatch(/^#[0-9a-f]{6}$/);

    expect(isLightColor({ r: 255, g: 255, b: 255, a: 1 })).toBe(true);
    expect(isLightColor({ r: 10, g: 12, b: 14, a: 1 })).toBe(false);
  });
});

describe('ColorPicker & CustomThemeBuilder integration', () => {
  it('switches HEX / RGB / HSL formats, commits hex edits, and supports keyboard sliders', () => {
    const handleChange = vi.fn();
    render(
      <ColorPickerPanel
        defaultValue="#ff5500"
        onChange={handleChange}
        swatches={['#000000', '#38bdf8']}
      />,
    );

    const hexInput = screen.getByLabelText('Hex color') as HTMLInputElement;
    expect(hexInput.value).toBe('FF5500');

    fireEvent.change(hexInput, { target: { value: '10b981' } });
    fireEvent.keyDown(hexInput, { key: 'Enter' });
    expect(handleChange).toHaveBeenCalledWith('#10b981');

    // Cycle HEX -> RGB
    fireEvent.click(screen.getByRole('button', { name: /Switch format/i }));
    const redChannel = screen.getByLabelText('R') as HTMLInputElement;
    fireEvent.change(redChannel, { target: { value: '255' } });
    fireEvent.keyDown(redChannel, { key: 'Enter' });
    expect(handleChange).toHaveBeenLastCalledWith('#ffb981');

    // Cycle RGB -> HSL
    fireEvent.click(screen.getByRole('button', { name: /Switch format/i }));
    expect(screen.getByLabelText('H')).toBeInTheDocument();
    expect(screen.getByLabelText('S')).toBeInTheDocument();
    expect(screen.getByLabelText('L')).toBeInTheDocument();

    // Keyboard stepping on Hue slider
    const hueSlider = screen.getByRole('slider', { name: 'Hue' });
    fireEvent.keyDown(hueSlider, { key: 'End' });
    expect(hueSlider).toHaveAttribute('aria-valuenow', '360');

    // Click swatch
    fireEvent.click(screen.getByRole('button', { name: '#38bdf8' }));
    expect(handleChange).toHaveBeenCalledWith('#38bdf8');
  });

  it('opens popover trigger, closes on Escape, and updates CustomThemeBuilder palette', async () => {
    const handleSaveTheme = vi.fn(async () => undefined);
    const stealthTheme = TYPING_THEMES[0]!;

    render(
      <CustomThemeBuilder
        baseTheme={stealthTheme}
        editingTheme={null}
        onSaveTheme={handleSaveTheme}
        onCancelEdit={vi.fn()}
      />,
    );

    const accentTrigger = screen.getByRole('button', { name: 'Accent / Caret color picker' });
    fireEvent.click(accentTrigger);

    expect(screen.getByRole('dialog', { name: 'Accent / Caret color picker dialog' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '#e2b714' }));

    const accentHexInput = screen.getByLabelText('Accent / Caret') as HTMLInputElement;
    await waitFor(() => {
      expect(accentHexInput.value.toLowerCase()).toBe('#e2b714');
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Accent / Caret color picker dialog' })).not.toBeInTheDocument();
  });

  it('supports standalone ColorPicker light-dismiss on outside pointerdown', () => {
    render(
      <div>
        <ColorPicker defaultValue="#d1d1d1" ariaLabel="Standalone picker" />
        <button type="button">Outside target</button>
      </div>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Standalone picker' }));
    expect(screen.getByRole('dialog', { name: 'Standalone picker dialog' })).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside target' }));
    expect(screen.queryByRole('dialog', { name: 'Standalone picker dialog' })).not.toBeInTheDocument();
  });
});
