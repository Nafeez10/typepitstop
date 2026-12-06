import { useState } from 'react';
import { cn } from '@/lib/utils';
import { parseHexColor } from '@/utils/colorMath';
import { FIELD_INPUT_CLASS, FIELD_SHELL_CLASS } from './constants';

interface Props {
  hex: string;
  onCommit: (nextHex: string) => void;
  disabled?: boolean;
}

const HexField = ({ hex, onCommit, disabled }: Props) => {
  const [draft, setDraft] = useState<string | null>(null);
  const displayedHex = (draft ?? hex).replace(/^#/, '').toUpperCase();

  const commitDraft = (rawValue: string) => {
    setDraft(null);
    if (parseHexColor(rawValue)) {
      onCommit(rawValue.startsWith('#') ? rawValue : `#${rawValue}`);
    }
  };

  return (
    <label className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <span className={FIELD_SHELL_CLASS}>
        <span className="pl-2.5 font-mono-typing text-xs text-[var(--tp-subtext)]">#</span>
        <input
          type="text"
          spellCheck={false}
          autoComplete="off"
          value={displayedHex}
          disabled={disabled}
          aria-label="Hex color"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={(event) => commitDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitDraft(event.currentTarget.value);
            }
          }}
          className={cn(FIELD_INPUT_CLASS, 'pl-1 pr-2.5 text-left uppercase tracking-[0.08em]')}
        />
      </span>
      <span className="font-mono-typing text-[10px] font-medium tracking-[0.08em] text-[var(--tp-subtext)]">
        HEX
      </span>
    </label>
  );
};

export default HexField;

