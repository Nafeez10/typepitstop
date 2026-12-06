import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { parseHexColor, rgbaToHex } from '@/utils/colorMath';
import ColorPickerPanel from './ColorPickerPanel';
import { CHECKERBOARD_BACKGROUND, DEFAULT_COLOR_HEX, FOCUS_RING_CLASS } from './constants';
import { computePopoverCoordinates } from './pointerHelpers';
import type { ColorPickerProps, PopoverCoordinates } from './types';

const ColorPicker = ({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  side = 'bottom',
  align = 'start',
  showValue = true,
  ariaLabel,
  children,
  className,
  ...panelProps
}: ColorPickerProps) => {
  const { value, defaultValue, alpha, disabled } = panelProps;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const popoverId = useId();

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? internalOpen;

  const [internalHex, setInternalHex] = useState(() => value ?? defaultValue ?? DEFAULT_COLOR_HEX);
  const activeHex = value ?? internalHex;

  const [coordinates, setCoordinates] = useState<PopoverCoordinates>({ top: 0, left: 0 });

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [controlledOpen, onOpenChange],
  );

  const displayHex = useMemo(() => {
    const parsed = parseHexColor(activeHex);
    return parsed ? rgbaToHex(parsed, Boolean(alpha)) : activeHex;
  }, [activeHex, alpha]);

  const updatePosition = useCallback(() => {
    const triggerElement = triggerRef.current;
    if (!triggerElement) {
      return;
    }
    const triggerRect = triggerElement.getBoundingClientRect();
    const measuredHeight = popoverRef.current?.offsetHeight || 296;
    setCoordinates(computePopoverCoordinates(triggerRect, measuredHeight, side, align));
  }, [side, align]);

  useLayoutEffect(() => {
    if (!isOpen) {
      return;
    }
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('pointerdown', handlePointerDownOutside);
    window.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDownOutside);
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, setOpen, updatePosition]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-controls={isOpen ? popoverId : undefined}
        aria-haspopup="dialog"
        aria-label={ariaLabel ?? `Select color (${displayHex.toUpperCase()})`}
        onClick={() => setOpen(!isOpen)}
        className={cn(
          'inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg)] px-2 text-sm text-[var(--tp-text)]',
          'transition-[border-color,background-color,transform] duration-100 ease-out',
          'hover:border-[var(--tp-accent)] active:scale-[0.97]',
          'disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none motion-reduce:active:scale-100',
          FOCUS_RING_CLASS,
          'focus-visible:ring-offset-[var(--tp-bg)]',
          className,
        )}
      >
        {children ?? (
          <>
            <span
              aria-hidden="true"
              className="size-5 shrink-0 rounded-[4px] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--tp-text)_18%,transparent)]"
              style={{ background: CHECKERBOARD_BACKGROUND }}
            >
              <span className="block size-full rounded-[4px]" style={{ backgroundColor: displayHex }} />
            </span>
            {showValue && (
              <span className="font-mono-typing text-xs font-medium uppercase tabular-nums tracking-[0.04em]">
                {displayHex}
              </span>
            )}
          </>
        )}
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={popoverId}
            ref={popoverRef}
            role="dialog"
            aria-label={ariaLabel ? `${ariaLabel} dialog` : 'Color picker'}
            style={{ top: coordinates.top, left: coordinates.left }}
            className="fixed z-50 outline-none"
          >
            <ColorPickerPanel
              {...panelProps}
              onChange={(nextHex) => {
                setInternalHex(nextHex);
                panelProps.onChange?.(nextHex);
              }}
            />
          </div>,
          document.body,
        )}
    </>
  );
};

export default ColorPicker;

