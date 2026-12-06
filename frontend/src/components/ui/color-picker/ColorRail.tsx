import { useCallback, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import { clampNumber, roundNumber } from '@/utils/colorMath';
import { FOCUS_RING_CLASS, THUMB_RING_CLASS } from './constants';
import { pointerRatio, resolveArrowStep, usePointerDrag } from './pointerHelpers';

interface Props {
  label: string;
  value: number;
  max: number;
  step?: number;
  valueText: string;
  trackStyle: CSSProperties;
  thumbColor: string;
  onChange: (nextValue: number) => void;
  disabled?: boolean;
}

const ColorRail = ({
  label,
  value,
  max,
  step = 1,
  valueText,
  trackStyle,
  thumbColor,
  onChange,
  disabled,
}: Props) => {
  const applyPointer = useCallback(
    (element: HTMLElement, event: { clientX: number; clientY: number }) => {
      onChange(roundNumber(pointerRatio(element, event).ratioX * max, 2));
    },
    [max, onChange],
  );

  const { dragging, handlers } = usePointerDrag(applyPointer, disabled);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) {
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      onChange(event.key === 'Home' ? 0 : max);
      return;
    }
    const unitStep = step * (event.shiftKey ? 10 : 1);
    const delta = resolveArrowStep(event.key, unitStep, step * 10);
    if (!delta) {
      return;
    }
    event.preventDefault();
    onChange(roundNumber(clampNumber(value + (delta.deltaX || delta.deltaY), 0, max), 2));
  };

  return (
    <div
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={roundNumber(value, 1)}
      aria-valuetext={valueText}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={handleKeyDown}
      {...handlers}
      className={cn(
        'relative h-3 w-full touch-none select-none rounded-full',
        'shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--tp-text)_14%,transparent)]',
        disabled ? 'cursor-not-allowed' : dragging ? 'cursor-grabbing' : 'cursor-pointer',
        FOCUS_RING_CLASS,
      )}
      style={trackStyle}
    >
      <span
        data-dragging={dragging || undefined}
        className={cn(
          THUMB_RING_CLASS,
          'top-1/2 size-[18px] -translate-x-1/2 -translate-y-1/2 transition-transform duration-100 ease-out data-[dragging]:scale-110 motion-reduce:transition-none motion-reduce:data-[dragging]:scale-100',
        )}
        style={{
          left: `calc(9px + ${value / max} * (100% - 18px))`,
          background: thumbColor,
        }}
      />
    </div>
  );
};

export default ColorRail;

