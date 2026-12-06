import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type AnimationEvent as ReactAnimationEvent,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import GlideSelectMenu from './GlideSelectMenu';
import GlideSelectTrigger from './GlideSelectTrigger';
import {
  DEFAULT_GLIDE_OPTIONS,
  GLIDE_SELECT_SIZES,
  LIST_PADDING_PX,
  ROW_GAP_PX,
} from './constants';
import { findTypeaheadIndex, normalizeOption } from './selectHelpers';
import type {
  GlideSelectPhase,
  GlideSelectPlacement,
  GlideSelectProps,
  ScrubSession,
} from './types';
import { useGlideSelectPosition } from './useGlideSelectPosition';

const GlideSelect = ({
  id,
  options = DEFAULT_GLIDE_OPTIONS,
  value,
  defaultValue,
  onChange,
  placeholder = 'Select…',
  showTags = true,
  accentColor = 'var(--tp-accent)',
  surfaceColor = 'var(--tp-bg-subtle)',
  highlightColor = 'color-mix(in srgb, var(--tp-text) 12%, var(--tp-bg-subtle))',
  textColor = 'var(--tp-text)',
  size = 'md',
  radius = 10,
  menuWidth = 176,
  placement = 'bottom',
  align = 'left',
  popDuration = 180,
  glideDuration = 220,
  rememberPosition = true,
  disabled = false,
  ariaLabel = 'Select',
  className = '',
}: GlideSelectProps) => {
  const items = useMemo(() => options.map(normalizeOption), [options]);
  const [internalValue, setInternalValue] = useState(defaultValue ?? '');
  const currentValue = value ?? internalValue;
  const selectedIndex = items.findIndex((item) => item.value === currentValue);
  const selectedOption = selectedIndex >= 0 ? items[selectedIndex] : undefined;

  const [phase, setPhase] = useState<GlideSelectPhase>('closed');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [side, setSide] = useState<GlideSelectPlacement>(placement);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const instantRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scrubRef = useRef<ScrubSession | null>(null);
  const triggerPointerHandledRef = useRef(false);
  const listPointerHandledRef = useRef(false);
  const controlId = useId();

  const sizeConfig = GLIDE_SELECT_SIZES[size] ?? GLIDE_SELECT_SIZES.md;
  const rowStepPx = sizeConfig.row + ROW_GAP_PX;
  const popOutDuration = Math.round((popDuration * 2) / 3);

  useGlideSelectPosition({
    phase,
    placement,
    selectedIndex,
    activeIndex,
    rowStepPx,
    rootRef,
    menuRef,
    pillRef,
    instantRef,
    onSideChange: setSide,
  });

  const openMenu = useCallback(
    (viaKeyboard: boolean) => {
      if (disabled) {
        return;
      }
      clearTimeout(closeTimerRef.current);
      instantRef.current = true;
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : viaKeyboard ? 0 : null);
      setPhase('open');
    },
    [disabled, selectedIndex],
  );

  const closeMenu = useCallback(
    (mode: 'instant' | 'pop') => {
      setActiveIndex(null);
      clearTimeout(closeTimerRef.current);
      const menuElement = menuRef.current;
      if (mode === 'instant' || !menuElement) {
        setPhase('closed');
        return;
      }
      menuElement.style.transitionDuration = '';
      menuElement.dataset.state = 'closed';
      setPhase('closing');
      closeTimerRef.current = setTimeout(() => setPhase('closed'), popOutDuration + 20);
    },
    [popOutDuration],
  );

  const pickOption = useCallback(
    (index: number, viaKeyboard: boolean) => {
      const targetOption = items[index];
      if (!targetOption) {
        closeMenu('instant');
        return;
      }
      if (targetOption.value !== currentValue) {
        if (value === undefined) {
          setInternalValue(targetOption.value);
        }
        onChange?.(targetOption.value, targetOption);
        if (!viaKeyboard && rootRef.current) {
          rootRef.current.dataset.swap = '';
        }
      }
      closeMenu('instant');
      triggerRef.current?.focus({ preventScroll: true });
    },
    [closeMenu, currentValue, items, onChange, value],
  );

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const pressedKey = event.key;
    const itemCount = items.length;
    const currentCursor = activeIndex ?? Math.max(0, selectedIndex);

    if (phase !== 'open') {
      if (
        pressedKey === 'Enter' ||
        pressedKey === ' ' ||
        pressedKey === 'ArrowDown' ||
        pressedKey === 'ArrowUp'
      ) {
        event.preventDefault();
        openMenu(true);
      }
      return;
    }

    const moveActiveTo = (targetIndex: number) => {
      event.preventDefault();
      instantRef.current = true;
      setActiveIndex(Math.min(itemCount - 1, Math.max(0, targetIndex)));
    };

    if (pressedKey === 'ArrowDown' || pressedKey === 'ArrowUp') {
      const offset = pressedKey === 'ArrowDown' ? 1 : -1;
      moveActiveTo(activeIndex === null ? currentCursor : currentCursor + offset);
    } else if (pressedKey === 'Home' || pressedKey === 'End') {
      moveActiveTo(pressedKey === 'Home' ? 0 : itemCount - 1);
    } else if (pressedKey === 'Enter' || pressedKey === ' ') {
      event.preventDefault();
      pickOption(currentCursor, true);
    } else if (pressedKey === 'Escape' || pressedKey === 'Tab') {
      if (pressedKey === 'Escape') {
        event.preventDefault();
      }
      closeMenu('instant');
    } else if (
      pressedKey.length === 1 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      moveActiveTo(findTypeaheadIndex(items, currentCursor, pressedKey));
    }
  };

  useEffect(() => {
    if (phase === 'closed') {
      return undefined;
    }
    const handlePointerDownOutside = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        closeMenu('pop');
      }
    };
    document.addEventListener('pointerdown', handlePointerDownOutside, true);
    return () => document.removeEventListener('pointerdown', handlePointerDownOutside, true);
  }, [phase, closeMenu]);

  useEffect(() => {
    if (disabled && phase !== 'closed') {
      closeMenu('instant');
    }
  }, [disabled, phase, closeMenu]);

  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  const resolveRowIndexAtY = (clientY: number): number | null => {
    const scrubSession = scrubRef.current;
    if (!scrubSession) {
      return null;
    }
    const scrollContainer = menuRef.current;
    const scrollOffset = scrollContainer ? scrollContainer.scrollTop : 0;
    const rowIndex = Math.floor(
      (clientY - scrubSession.top + scrollOffset - LIST_PADDING_PX) / rowStepPx,
    );
    return rowIndex >= 0 && rowIndex < items.length ? rowIndex : null;
  };

  const handleListDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (scrubRef.current) {
      return;
    }
    listPointerHandledRef.current = true;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Ignore pointer capture unsupported in simulated environments
    }
    scrubRef.current = {
      pointerId: event.pointerId,
      top: event.currentTarget.getBoundingClientRect().top,
    };
    instantRef.current = true;
    setActiveIndex(resolveRowIndexAtY(event.clientY));
  };

  const handleListMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!scrubRef.current || scrubRef.current.pointerId !== event.pointerId) {
      return;
    }
    const nextRowIndex = resolveRowIndexAtY(event.clientY);
    if (nextRowIndex !== activeIndex) {
      setActiveIndex(nextRowIndex);
    }
  };

  const handleListUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!scrubRef.current || scrubRef.current.pointerId !== event.pointerId) {
      return;
    }
    const pickedIndex =
      event.type === 'pointerup' ? resolveRowIndexAtY(event.clientY) : null;
    scrubRef.current = null;
    if (pickedIndex !== null) {
      pickOption(pickedIndex, false);
    } else if (!rememberPosition) {
      setActiveIndex(null);
    }
  };

  const handleListOver = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || scrubRef.current) {
      return;
    }
    const optionRow = (event.target as HTMLElement).closest<HTMLElement>('[data-index]');
    if (!optionRow) {
      return;
    }
    const hoveredIndex = Number(optionRow.dataset.index);
    if (hoveredIndex !== activeIndex) {
      setActiveIndex(hoveredIndex);
    }
  };

  const handleTriggerPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || disabled) {
      return;
    }
    triggerPointerHandledRef.current = true;
    event.currentTarget.focus({ preventScroll: true });
    if (phase === 'open') {
      closeMenu('pop');
    } else {
      openMenu(false);
    }
  };

  const handleTriggerClick = () => {
    if (triggerPointerHandledRef.current) {
      triggerPointerHandledRef.current = false;
      return;
    }
    if (phase === 'open') {
      closeMenu('pop');
    } else {
      openMenu(false);
    }
  };

  const handleMenuClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (listPointerHandledRef.current) {
      listPointerHandledRef.current = false;
      return;
    }
    const optionRow = (event.target as HTMLElement).closest<HTMLElement>('[data-index]');
    if (!optionRow) {
      return;
    }
    const rowIndex = Number(optionRow.dataset.index);
    if (!Number.isNaN(rowIndex)) {
      pickOption(rowIndex, false);
    }
  };

  const transformOrigin = `${side === 'bottom' ? 'top' : 'bottom'} ${align}`;

  const cssVariables = {
    '--gs-accent': accentColor,
    '--gs-surface': surfaceColor,
    '--gs-highlight': highlightColor,
    '--gs-text': textColor,
    '--gs-radius': `${radius}px`,
    '--gs-inner-radius': `${Math.max(3, radius - 4)}px`,
    '--gs-chip': `${sizeConfig.chip}px`,
    '--gs-row': `${sizeConfig.row}px`,
    '--gs-font': `${sizeConfig.font}px`,
    '--gs-menu-w': `${menuWidth}px`,
    '--gs-pop': `${popDuration}ms`,
    '--gs-pop-out': `${popOutDuration}ms`,
    '--gs-glide': `${glideDuration}ms`,
    '--gs-origin': transformOrigin,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`group relative inline-block data-[disabled]:opacity-50${className ? ` ${className}` : ''}`}
      data-size={size}
      data-disabled={disabled ? '' : undefined}
      style={cssVariables}
      onAnimationEnd={(event: ReactAnimationEvent<HTMLDivElement>) => {
        if (event.animationName === 'gs-swap' && rootRef.current) {
          delete rootRef.current.dataset.swap;
        }
      }}
    >
      <GlideSelectTrigger
        id={id}
        controlId={controlId}
        triggerRef={triggerRef}
        phase={phase}
        activeIndex={activeIndex}
        selectedOption={selectedOption}
        currentValue={currentValue}
        placeholder={placeholder}
        disabled={disabled}
        ariaLabel={ariaLabel}
        onPointerDown={handleTriggerPointerDown}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
      />
      {phase !== 'closed' && (
        <div onClick={handleMenuClick}>
          <GlideSelectMenu
            controlId={controlId}
            menuRef={menuRef}
            pillRef={pillRef}
            items={items}
            selectedIndex={selectedIndex}
            activeIndex={activeIndex}
            side={side}
            align={align}
            showTags={showTags}
            ariaLabel={ariaLabel}
            onListOver={handleListOver}
            onListLeave={() => {
              if (!scrubRef.current && !rememberPosition) {
                setActiveIndex(null);
              }
            }}
            onListDown={handleListDown}
            onListMove={handleListMove}
            onListUp={handleListUp}
          />
        </div>
      )}
    </div>
  );
};

export default GlideSelect;
