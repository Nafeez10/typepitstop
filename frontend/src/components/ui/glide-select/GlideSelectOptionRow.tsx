import { Check } from 'lucide-react';
import type { GlideSelectOption } from './types';

interface Props {
  optionId: string;
  index: number;
  option: GlideSelectOption;
  isSelected: boolean;
  showTags: boolean;
}

const GlideSelectOptionRow = ({
  optionId,
  index,
  option,
  isSelected,
  showTags,
}: Props) => (
  <div
    id={optionId}
    role="option"
    aria-selected={isSelected}
    data-index={index}
    className="relative z-[1] flex cursor-pointer items-center gap-2 pr-2 pl-2.5 select-none [-webkit-tap-highlight-color:transparent] [height:var(--gs-row)] [border-radius:var(--gs-inner-radius)] [color:var(--gs-text)] [font-size:var(--gs-font)] [transition:background-color_150ms_ease] aria-selected:[background:color-mix(in_srgb,var(--gs-highlight)_60%,transparent)] group-data-[live]/list:aria-selected:bg-transparent"
  >
    <span className="min-w-0 flex-1 truncate font-medium">{option.label}</span>
    {showTags && option.tag ? (
      <span className="shrink-0 font-mono-typing [color:color-mix(in_srgb,var(--gs-text)_55%,transparent)] [font-size:calc(var(--gs-font)_-_2px)]">
        {option.tag}
      </span>
    ) : null}
    <span
      className="inline-flex shrink-0 invisible [color:var(--gs-accent)] data-[on]:visible"
      data-on={isSelected ? '' : undefined}
      aria-hidden="true"
    >
      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
    </span>
  </div>
);

export default GlideSelectOptionRow;

