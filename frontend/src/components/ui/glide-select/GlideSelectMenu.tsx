import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import GlideSelectOptionRow from './GlideSelectOptionRow';
import type { GlideSelectAlign, GlideSelectOption, GlideSelectPlacement } from './types';

interface Props {
  controlId: string;
  menuRef: RefObject<HTMLDivElement | null>;
  pillRef: RefObject<HTMLSpanElement | null>;
  items: readonly GlideSelectOption[];
  selectedIndex: number;
  activeIndex: number | null;
  side: GlideSelectPlacement;
  align: GlideSelectAlign;
  showTags: boolean;
  ariaLabel: string;
  onListOver: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onListLeave: () => void;
  onListDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onListMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onListUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
}

const GlideSelectMenu = ({
  controlId,
  menuRef,
  pillRef,
  items,
  selectedIndex,
  activeIndex,
  side,
  align,
  showTags,
  ariaLabel,
  onListOver,
  onListLeave,
  onListDown,
  onListMove,
  onListUp,
}: Props) => (
  <div
    ref={menuRef}
    className="absolute z-40 max-h-72 min-w-full scale-95 overflow-y-auto border border-[var(--tp-border)] p-1 opacity-0 [width:var(--gs-menu-w)] [border-radius:var(--gs-radius)] [background:var(--gs-surface)] [box-shadow:0_8px_24px_color-mix(in_srgb,#000_45%,transparent)] [transform-origin:var(--gs-origin)] [transition:opacity_var(--gs-pop)_cubic-bezier(0.23,1,0.32,1),transform_var(--gs-pop)_cubic-bezier(0.23,1,0.32,1)] data-[state=open]:scale-100 data-[state=open]:opacity-100 data-[state=closed]:pointer-events-none data-[state=closed]:[transition-duration:var(--gs-pop-out)] data-[side=bottom]:top-[calc(100%+6px)] data-[side=top]:bottom-[calc(100%+6px)] data-[align=left]:left-0 data-[align=right]:right-0 motion-reduce:[transform:none]! motion-reduce:[transition:opacity_var(--gs-pop)_ease] motion-reduce:data-[state=closed]:[transition-duration:var(--gs-pop-out)]"
    data-state="open"
    data-side={side}
    data-align={align}
  >
    <div
      id={`${controlId}-list`}
      role="listbox"
      aria-label={ariaLabel}
      className="group/list relative grid touch-none gap-px"
      data-live={activeIndex !== null ? '' : undefined}
      onPointerOver={onListOver}
      onPointerLeave={onListLeave}
      onPointerDown={onListDown}
      onPointerMove={onListMove}
      onPointerUp={onListUp}
      onPointerCancel={onListUp}
      onLostPointerCapture={onListUp}
    >
      <span
        ref={pillRef}
        className="pointer-events-none absolute top-0 right-0 left-0 opacity-0 [height:var(--gs-row)] [border-radius:var(--gs-inner-radius)] [background:var(--gs-highlight)] [transition:transform_var(--gs-glide)_cubic-bezier(0.23,1,0.32,1),opacity_150ms_ease] motion-reduce:[transition:opacity_150ms_ease]"
        aria-hidden="true"
      />
      {items.map((option, index) => (
        <GlideSelectOptionRow
          key={option.value}
          optionId={`${controlId}-${index}`}
          index={index}
          option={option}
          isSelected={index === selectedIndex}
          showTags={showTags}
        />
      ))}
    </div>
  </div>
);

export default GlideSelectMenu;

