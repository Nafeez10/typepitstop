import { useCallback, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import {
  clampNumber,
  hsvaToCssString,
  roundNumber,
  type HsvaColor,
} from '@/utils/colorMath';
import { FOCUS_RING_CLASS, THUMB_RING_CLASS } from './constants';
import { pointerRatio, resolveArrowStep, usePointerDrag } from './pointerHelpers';

interface Props {
  hsva: HsvaColor;
  onChange: (next: { s: number; v: number }) => void;
  disabled?: boolean;
  className?: string;
}

const SaturationCanvas = ({ hsva, onChange, disabled, className }: Props) => {
  const applyPointer = useCallback(
    (element: HTMLElement, event: { clientX: number; clientY: number }) => {
      const { ratioX, ratioY } = pointerRatio(element, event);
      onChange({
        s: roundNumber(ratioX * 100, 1),
        v: roundNumber((1 - ratioY) * 100, 1),
      });
    },
    [onChange],
  );

  const { dragging, handlers } = usePointerDrag(applyPointer, disabled);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) {
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      onChange(event.key === 'Home' ? { s: 0, v: 100 } : { s: 100, v: 100 });
      return;
    }
    const delta = resolveArrowStep(event.key, event.shiftKey ? 10 : 1, 10);
    if (!delta) {
      return;
    }
    event.preventDefault();
    onChange({
      s: clampNumber(hsva.s + delta.deltaX),
      v: clampNumber(hsva.v + delta.deltaY),
    });
  };

  return (
    <div
      role="slider"
      aria-label="Saturation and brightness"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(hsva.s)}
      aria-valuetext={`Saturation ${Math.round(hsva.s)}%, brightness ${Math.round(hsva.v)}%`}
      aria-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={handleKeyDown}
      {...handlers}
      className={cn(
        'relative isolate w-full touch-none select-none',
        disabled ? 'cursor-not-allowed' : dragging ? 'cursor-grabbing' : 'cursor-crosshair',
        FOCUS_RING_CLASS,
        'focus-visible:ring-inset focus-visible:ring-offset-0',
        className,
      )}
      style={{ backgroundColor: `hsl(${hsva.h} 100% 50%)` }}
    >
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#fff,transparent)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,#000,transparent)]" />
      <span
        data-dragging={dragging || undefined}
        className={cn(
          THUMB_RING_CLASS,
          'size-4 -translate-x-1/2 -translate-y-1/2 transition-transform duration-100 ease-out data-[dragging]:scale-110 motion-reduce:transition-none motion-reduce:data-[dragging]:scale-100',
        )}
        style={{
          left: `clamp(8px, ${hsva.s}%, calc(100% - 8px))`,
          top: `clamp(8px, ${100 - hsva.v}%, calc(100% - 8px))`,
          backgroundColor: hsvaToCssString({ ...hsva, a: 1 }, false),
        }}
      />
    </div>
  );
};

export default SaturationCanvas;

