import { AtSign, Clock, Hash, Quote, Type } from 'lucide-react';
import {
  QUOTE_LENGTH_OPTIONS,
  TIME_MODE_OPTIONS,
  WORDS_MODE_OPTIONS,
} from '@/constants/typing';
import { usePreferences } from '@/context/PreferencesContext';

interface Props {
  mode: 'time' | 'words' | 'quote';
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
  onModeChange: (mode: 'time' | 'words' | 'quote', defaultValue: number) => void;
  onModeValueChange: (value: number) => void;
  onTogglePunctuation: () => void;
  onToggleNumbers: () => void;
}

const ModeConfigBar = ({
  mode,
  modeValue,
  punctuation,
  numbers,
  onModeChange,
  onModeValueChange,
  onTogglePunctuation,
  onToggleNumbers,
}: Props) => {
  const { isFocusDimmed } = usePreferences();

  return (
    <div
      role="toolbar"
      aria-label="Typing test configuration"
      className={`mx-auto flex flex-wrap items-center justify-center gap-2.5 text-[11px] sm:text-xs font-medium transition-opacity duration-300 ${
        isFocusDimmed ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex items-center gap-1 rounded-lg bg-[var(--tp-bg-subtle)] px-2 py-1">
        <button
          type="button"
          onClick={onTogglePunctuation}
          aria-pressed={punctuation}
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
            punctuation
              ? 'text-[var(--tp-accent)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <AtSign className="h-3.5 w-3.5" aria-hidden="true" />
          punctuation
        </button>
        <button
          type="button"
          onClick={onToggleNumbers}
          aria-pressed={numbers}
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
            numbers
              ? 'text-[var(--tp-accent)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <Hash className="h-3.5 w-3.5" aria-hidden="true" />
          numbers
        </button>
      </div>

      <div className="flex items-center gap-1 rounded-lg bg-[var(--tp-bg-subtle)] px-2 py-1">
        <button
          type="button"
          onClick={() => onModeChange('time', 30)}
          aria-pressed={mode === 'time'}
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
            mode === 'time'
              ? 'text-[var(--tp-accent)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          time
        </button>
        <button
          type="button"
          onClick={() => onModeChange('words', 25)}
          aria-pressed={mode === 'words'}
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
            mode === 'words'
              ? 'text-[var(--tp-accent)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <Type className="h-3.5 w-3.5" aria-hidden="true" />
          words
        </button>
        <button
          type="button"
          onClick={() => onModeChange('quote', 25)}
          aria-pressed={mode === 'quote'}
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
            mode === 'quote'
              ? 'text-[var(--tp-accent)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <Quote className="h-3.5 w-3.5" aria-hidden="true" />
          quote
        </button>
      </div>

      <div className="flex items-center gap-1 rounded-lg bg-[var(--tp-bg-subtle)] px-2 py-1 font-mono-typing">
        {mode === 'time' &&
          TIME_MODE_OPTIONS.map((secondsOption) => (
            <button
              key={secondsOption}
              type="button"
              onClick={() => onModeValueChange(secondsOption)}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                modeValue === secondsOption
                  ? 'font-bold text-[var(--tp-accent)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
              }`}
            >
              {secondsOption}
            </button>
          ))}

        {mode === 'words' &&
          WORDS_MODE_OPTIONS.map((wordCountOption) => (
            <button
              key={wordCountOption}
              type="button"
              onClick={() => onModeValueChange(wordCountOption)}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                modeValue === wordCountOption
                  ? 'font-bold text-[var(--tp-accent)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
              }`}
            >
              {wordCountOption}
            </button>
          ))}

        {mode === 'quote' &&
          QUOTE_LENGTH_OPTIONS.map((quoteOption) => (
            <button
              key={quoteOption.label}
              type="button"
              onClick={() => onModeValueChange(quoteOption.value)}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                modeValue === quoteOption.value
                  ? 'font-bold text-[var(--tp-accent)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
              }`}
            >
              {quoteOption.label}
            </button>
          ))}
      </div>
    </div>
  );
};

export default ModeConfigBar;
