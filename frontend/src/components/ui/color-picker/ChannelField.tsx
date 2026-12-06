import { useState } from 'react';
import { clampNumber } from '@/utils/colorMath';
import { FIELD_INPUT_CLASS, FIELD_SHELL_CLASS } from './constants';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (nextValue: number) => void;
  disabled?: boolean;
}

const ChannelField = ({ label, value, min, max, onCommit, disabled }: Props) => {
  const [draft, setDraft] = useState<string | null>(null);
  const displayedValue = draft ?? String(Math.round(value));

  const commitDraft = (rawValue: string) => {
    const parsed = Number.parseFloat(rawValue);
    setDraft(null);
    if (Number.isNaN(parsed)) {
      return;
    }
    onCommit(clampNumber(Math.round(parsed), min, max));
  };

  return (
    <label className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <span className={FIELD_SHELL_CLASS}>
        <input
          type="text"
          inputMode="numeric"
          value={displayedValue}
          disabled={disabled}
          aria-label={label}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={(event) => commitDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitDraft(event.currentTarget.value);
            }
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              const delta = (event.shiftKey ? 10 : 1) * (event.key === 'ArrowUp' ? 1 : -1);
              setDraft(null);
              onCommit(clampNumber(Math.round(value) + delta, min, max));
            }
          }}
          className={FIELD_INPUT_CLASS}
        />
      </span>
      <span className="font-mono-typing text-[10px] font-medium tracking-[0.08em] text-[var(--tp-subtext)]">
        {label}
      </span>
    </label>
  );
};

export default ChannelField;

