import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isLightColor, parseHexColor, type RgbaColor } from '@/utils/colorMath';
import { FOCUS_RING_CLASS } from './constants';

interface Props {
  swatches: readonly string[];
  activeHex: string;
  alphaValue: number;
  disabled?: boolean;
  onSelectSwatch: (rgba: RgbaColor) => void;
}

const ColorSwatches = ({
  swatches,
  activeHex,
  alphaValue,
  disabled,
  onSelectSwatch,
}: Props) => {
  if (swatches.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-1.5 border-t border-[var(--tp-border)] pt-3">
      {swatches.map((swatch) => {
        const selected = swatch.toLowerCase() === activeHex.slice(0, 7).toLowerCase();
        const parsedSwatch = parseHexColor(swatch);
        const darkCheckmark = parsedSwatch ? isLightColor(parsedSwatch) : false;

        return (
          <button
            key={swatch}
            type="button"
            disabled={disabled}
            aria-label={swatch}
            aria-pressed={selected}
            onClick={() => {
              const parsed = parseHexColor(swatch);
              if (parsed) {
                onSelectSwatch({ ...parsed, a: alphaValue });
              }
            }}
            className={cn(
              'size-5 cursor-pointer rounded-full',
              'shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--tp-text)_18%,transparent)]',
              'transition-transform duration-100 ease-out hover:scale-110 active:scale-[0.94]',
              'motion-reduce:transition-none motion-reduce:hover:scale-100',
              FOCUS_RING_CLASS,
            )}
            style={{ backgroundColor: swatch }}
          >
            <Check
              className={cn(
                'mx-auto h-3 w-3 stroke-[2.75]',
                selected ? 'opacity-100' : 'opacity-0',
                darkCheckmark
                  ? 'text-black/80'
                  : 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]',
              )}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
};

export default ColorSwatches;

