import { useState } from 'react';
import { ChevronsUpDown, Pipette } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  clampNumber,
  hslToHsva,
  hsvaToCssString,
  hsvaToHsl,
  parseHexColor,
  type ColorFormat,
} from '@/utils/colorMath';
import ChannelField from './ChannelField';
import ColorRail from './ColorRail';
import ColorSwatches from './ColorSwatches';
import HexField from './HexField';
import SaturationCanvas from './SaturationCanvas';
import { CHECKERBOARD_BACKGROUND, FOCUS_RING_CLASS, FORMAT_ORDER } from './constants';
import type { ColorPickerPanelProps } from './types';
import { useColorState } from './useColorState';
import { useEyeDropper } from './useEyeDropper';

const ColorPickerPanel = ({
  value,
  defaultValue,
  onChange,
  format = 'hex',
  alpha = false,
  eyedropper = true,
  swatches,
  disabled,
  className,
}: ColorPickerPanelProps) => {
  const { hsva, rgba, hex, withAlpha, updateHsva, setFromRgba } = useColorState({
    value,
    defaultValue,
    onChange,
    alpha,
  });

  const [activeFormat, setActiveFormat] = useState<ColorFormat>(format);
  const { supported: dropperSupported, pickColor } = useEyeDropper();
  const hsl = hsvaToHsl(hsva);
  const solidCss = hsvaToCssString({ ...hsva, a: 1 }, false);
  const currentCss = hsvaToCssString(hsva, withAlpha);

  const cycleFormat = () => {
    setActiveFormat(
      (previous) => FORMAT_ORDER[(FORMAT_ORDER.indexOf(previous) + 1) % FORMAT_ORDER.length] ?? 'hex',
    );
  };

  const handleEyedropper = async () => {
    const pickedHex = await pickColor();
    const parsed = pickedHex ? parseHexColor(pickedHex) : null;
    if (parsed) {
      setFromRgba({ ...parsed, a: hsva.a });
    }
  };

  const showDropper = eyedropper && dropperSupported;

  return (
    <div
      data-slot="color-picker-panel"
      className={cn(
        'w-[268px] overflow-hidden select-none rounded-xl border border-[var(--tp-border)]',
        'bg-[var(--tp-bg-subtle)] text-[var(--tp-text)] shadow-2xl',
        disabled && 'pointer-events-none opacity-45',
        className,
      )}
    >
      <SaturationCanvas
        hsva={hsva}
        disabled={disabled}
        onChange={(nextSatVal) => updateHsva(nextSatVal)}
        className="h-[164px]"
      />

      <div className="flex flex-col gap-3 p-3">
        <div className="flex items-center gap-2.5">
          {showDropper && (
            <button
              type="button"
              onClick={handleEyedropper}
              disabled={disabled}
              aria-label="Pick a color from the screen"
              className={cn(
                'grid size-8 shrink-0 cursor-pointer place-items-center rounded-md',
                'border border-[var(--tp-border)] bg-[var(--tp-bg)] text-[var(--tp-subtext)]',
                'transition-[color,background-color,border-color,transform] duration-100 ease-out',
                'hover:border-[var(--tp-accent)] hover:text-[var(--tp-text)] active:scale-[0.97]',
                'disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:active:scale-100',
                FOCUS_RING_CLASS,
              )}
            >
              <Pipette className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <span
            aria-hidden="true"
            className="size-8 shrink-0 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--tp-text)_18%,transparent)]"
            style={{ background: CHECKERBOARD_BACKGROUND }}
          >
            <span className="block size-full rounded-full" style={{ backgroundColor: currentCss }} />
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <ColorRail
              label="Hue"
              value={hsva.h}
              max={360}
              valueText={`${Math.round(hsva.h)} degrees`}
              disabled={disabled}
              onChange={(hue) => updateHsva({ h: hue })}
              thumbColor={`hsl(${hsva.h} 100% 50%)`}
              trackStyle={{
                backgroundImage:
                  'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
              }}
            />
            {withAlpha && (
              <ColorRail
                label="Opacity"
                value={hsva.a * 100}
                max={100}
                valueText={`${Math.round(hsva.a * 100)}%`}
                disabled={disabled}
                onChange={(alphaPct) => updateHsva({ a: clampNumber(alphaPct, 0, 100) / 100 })}
                thumbColor={currentCss}
                trackStyle={{
                  background: `linear-gradient(to right, transparent, ${solidCss}), ${CHECKERBOARD_BACKGROUND}`,
                }}
              />
            )}
          </div>
        </div>

        <div className="flex items-start gap-2">
          {activeFormat === 'hex' && (
            <HexField
              hex={hex}
              disabled={disabled}
              onCommit={(nextHex) => {
                const parsed = parseHexColor(nextHex);
                if (parsed) {
                  setFromRgba(withAlpha ? parsed : { ...parsed, a: hsva.a });
                }
              }}
            />
          )}

          {activeFormat === 'rgb' && (
            <>
              <ChannelField
                label="R"
                value={rgba.r}
                min={0}
                max={255}
                disabled={disabled}
                onCommit={(red) => setFromRgba({ ...rgba, r: red })}
              />
              <ChannelField
                label="G"
                value={rgba.g}
                min={0}
                max={255}
                disabled={disabled}
                onCommit={(green) => setFromRgba({ ...rgba, g: green })}
              />
              <ChannelField
                label="B"
                value={rgba.b}
                min={0}
                max={255}
                disabled={disabled}
                onCommit={(blue) => setFromRgba({ ...rgba, b: blue })}
              />
            </>
          )}

          {activeFormat === 'hsl' && (
            <>
              <ChannelField
                label="H"
                value={hsl.h}
                min={0}
                max={360}
                disabled={disabled}
                onCommit={(hue) => updateHsva(hslToHsva(hue, hsl.s, hsl.l, hsva.a))}
              />
              <ChannelField
                label="S"
                value={hsl.s}
                min={0}
                max={100}
                disabled={disabled}
                onCommit={(saturation) => updateHsva(hslToHsva(hsl.h, saturation, hsl.l, hsva.a))}
              />
              <ChannelField
                label="L"
                value={hsl.l}
                min={0}
                max={100}
                disabled={disabled}
                onCommit={(lightness) => updateHsva(hslToHsva(hsl.h, hsl.s, lightness, hsva.a))}
              />
            </>
          )}

          {withAlpha && activeFormat !== 'hex' && (
            <ChannelField
              label="A"
              value={hsva.a * 100}
              min={0}
              max={100}
              disabled={disabled}
              onCommit={(alphaPct) => updateHsva({ a: alphaPct / 100 })}
            />
          )}

          <button
            type="button"
            onClick={cycleFormat}
            disabled={disabled}
            aria-label={`Color format: ${activeFormat.toUpperCase()}. Switch format`}
            className={cn(
              'grid size-8 shrink-0 cursor-pointer place-items-center rounded-md',
              'text-[var(--tp-subtext)] transition-[color,background-color] duration-100 ease-out',
              'hover:bg-[var(--tp-bg)] hover:text-[var(--tp-text)] active:scale-[0.97]',
              'disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:active:scale-100',
              FOCUS_RING_CLASS,
            )}
          >
            <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {swatches && (
          <ColorSwatches
            swatches={swatches}
            activeHex={hex}
            alphaValue={hsva.a}
            disabled={disabled}
            onSelectSwatch={setFromRgba}
          />
        )}
      </div>
    </div>
  );
};

export default ColorPickerPanel;

