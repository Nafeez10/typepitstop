import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  RefObject,
} from 'react';
import { ChevronDown } from 'lucide-react';
import type { GlideSelectOption, GlideSelectPhase } from './types';

interface Props {
  id?: string;
  controlId: string;
  triggerRef: RefObject<HTMLButtonElement | null>;
  phase: GlideSelectPhase;
  activeIndex: number | null;
  selectedOption?: GlideSelectOption;
  currentValue: string;
  placeholder: string;
  disabled: boolean;
  ariaLabel: string;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onClick: () => void;
  onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void;
}

const GlideSelectTrigger = ({
  id,
  controlId,
  triggerRef,
  phase,
  activeIndex,
  selectedOption,
  currentValue,
  placeholder,
  disabled,
  ariaLabel,
  onPointerDown,
  onClick,
  onKeyDown,
}: Props) => (
  <button
    ref={triggerRef}
    id={id}
    type="button"
    role="combobox"
    aria-haspopup="listbox"
    aria-expanded={phase === 'open'}
    aria-controls={`${controlId}-list`}
    aria-activedescendant={activeIndex !== null ? `${controlId}-${activeIndex}` : undefined}
    aria-label={ariaLabel}
    disabled={disabled}
    onPointerDown={onPointerDown}
    onClick={onClick}
    onKeyDown={onKeyDown}
    className="group/trigger relative m-0 inline-flex cursor-pointer touch-manipulation items-center gap-1.5 border border-[var(--tp-border)] pr-2 pl-2.5 leading-none font-medium outline-none select-none [-webkit-tap-highlight-color:transparent] [font-family:inherit] [height:var(--gs-chip)] [border-radius:var(--gs-inner-radius)] [background:var(--gs-surface)] [color:var(--gs-text)] [font-size:var(--gs-font)] [transition:background-color_100ms_ease,border-color_100ms_ease,transform_160ms_cubic-bezier(0.23,1,0.32,1)] focus-visible:border-[var(--gs-accent)] disabled:cursor-default enabled:active:scale-[0.97] motion-reduce:enabled:active:scale-100 motion-reduce:[transition:background-color_100ms_ease] aria-expanded:[background:color-mix(in_srgb,var(--gs-highlight)_60%,var(--gs-surface))] [@media(hover:hover)_and_(pointer:fine)]:enabled:hover:[background:color-mix(in_srgb,var(--gs-highlight)_60%,var(--gs-surface))]"
  >
    <span
      className="data-[empty]:opacity-60 group-data-[swap]:animate-[gs-swap_160ms_ease] motion-reduce:group-data-[swap]:animate-none"
      key={currentValue}
      data-empty={selectedOption ? undefined : ''}
    >
      {selectedOption ? selectedOption.label : placeholder}
    </span>
    <span
      className="inline-flex [color:color-mix(in_srgb,var(--gs-text)_55%,transparent)] [transition:transform_200ms_cubic-bezier(0.23,1,0.32,1)] group-aria-expanded/trigger:rotate-180 motion-reduce:transition-none"
      aria-hidden="true"
    >
      <ChevronDown className="h-3 w-3 stroke-[2.5]" />
    </span>
  </button>
);

export default GlideSelectTrigger;
