import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Globe, RotateCcw } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import SmoothCaret from './SmoothCaret';
import TypingLiveHud from './TypingLiveHud';
import WordToken from './WordToken';

interface Props {
  words: string[];
  currentWordIndex: number;
  currentInput: string;
  typedWords: string[];
  status: 'idle' | 'running' | 'finished';
  disabled?: boolean;
  showInlineOpponents?: boolean;
  subtitleLabel?: string;
  onInputChange: (value: string) => void;
  onKeyDown: (key: string) => void;
  onCompositionStart: () => void;
  onCompositionEnd: (value: string) => void;
  onRestart?: () => void;
}

const LINE_HEIGHT_PX = 41.6;

const TypingArena = ({
  words,
  currentWordIndex,
  currentInput,
  typedWords,
  status,
  disabled = false,
  showInlineOpponents = false,
  subtitleLabel = 'english',
  onInputChange,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  onRestart,
}: Props) => {
  const { preferences } = usePreferences();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isFocused, setIsFocused] = useState(true);
  const [trackOffsetPx, setTrackOffsetPx] = useState(0);
  const tabPressedRecentlyRef = useRef(false);

  const focusInput = useCallback(() => {
    if (!disabled) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [disabled]);

  useEffect(() => {
    focusInput();
  }, [words, disabled, focusInput]);

  const measureTrackScroll = useCallback(() => {
    const trackElement = trackRef.current;
    if (!trackElement) {
      return;
    }

    const activeWordElement = trackElement.querySelector<HTMLElement>(
      `[data-word-index="${currentWordIndex}"]`,
    );
    if (!activeWordElement) {
      setTrackOffsetPx(0);
      return;
    }

    const activeTop = activeWordElement.offsetTop;
    const nextOffset = activeTop >= LINE_HEIGHT_PX * 1.5 ? activeTop - LINE_HEIGHT_PX : 0;
    setTrackOffsetPx(nextOffset);
  }, [currentWordIndex]);

  useLayoutEffect(() => {
    measureTrackScroll();
  }, [measureTrackScroll, currentInput]);

  useEffect(() => {
    const trackElement = trackRef.current;
    if (!trackElement) {
      return;
    }

    const observer = new ResizeObserver(() => {
      measureTrackScroll();
    });
    observer.observe(trackElement);

    let active = true;
    void document.fonts?.ready.then(() => {
      if (active) {
        measureTrackScroll();
      }
    });

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [measureTrackScroll]);

  const raceHeadroomPx = showInlineOpponents ? 44 : 0;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center">
      <div className="mb-1 flex items-center gap-1.5 text-xs text-[var(--tp-subtext)]">
        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{subtitleLabel}</span>
      </div>

      <div className="w-full">
        <TypingLiveHud />
      </div>

      <div
        onClick={focusInput}
        className="relative w-full cursor-text"
      >
        <input
          ref={inputRef}
          type="text"
          value={currentInput}
          disabled={disabled || status === 'finished'}
          aria-label="Typing input"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(event) => onInputChange(event.target.value)}
          onCompositionStart={onCompositionStart}
          onCompositionEnd={(event) => onCompositionEnd(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Tab' && onRestart) {
              event.preventDefault();
              tabPressedRecentlyRef.current = true;
              window.setTimeout(() => {
                tabPressedRecentlyRef.current = false;
              }, 1200);
              return;
            }
            if (event.key === 'Enter' && tabPressedRecentlyRef.current && onRestart) {
              event.preventDefault();
              tabPressedRecentlyRef.current = false;
              onRestart();
              return;
            }
            onKeyDown(event.key);
          }}
          className="pointer-events-none absolute opacity-0"
        />

        <div
          style={{
            height: `calc(3 * 2.6rem + ${raceHeadroomPx}px)`,
            paddingTop: `${raceHeadroomPx}px`,
          }}
          className="relative w-full overflow-hidden"
        >
          <div
            ref={trackRef}
            style={{
              transform: `translate3d(0, -${trackOffsetPx}px, 0)`,
            }}
            className={`tp-words-track relative flex flex-wrap font-mono-typing text-[1.65rem] select-none transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !isFocused && !disabled && status !== 'finished' ? 'opacity-35' : 'opacity-100'
            }`}
          >
            <SmoothCaret
              trackRef={trackRef}
              wordIndex={currentWordIndex}
              charIndex={currentInput.length}
              visible={!disabled && status !== 'finished' && isFocused}
              caretStyle={preferences.caretStyle}
              smoothSpeed={preferences.smoothCaret}
            />

            {words.map((word, index) => (
              <WordToken
                key={`${index}-${word}`}
                word={word}
                wordIndex={index}
                typedValue={
                  index === currentWordIndex ? currentInput : (typedWords[index] ?? '')
                }
                isCompleted={index < currentWordIndex}
                showInlineOpponents={showInlineOpponents}
              />
            ))}
          </div>

          {!isFocused && !disabled && status !== 'finished' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="rounded-lg bg-[var(--tp-bg-subtle)] px-4 py-2 text-sm font-medium text-[var(--tp-text)] shadow-lg">
                Click here or press any key to focus
              </span>
            </div>
          )}
        </div>
      </div>

      {onRestart && (
        <button
          type="button"
          onClick={onRestart}
          aria-label="Restart typing test"
          title="Restart test (Tab + Enter)"
          className="mt-6 rounded-lg p-2.5 text-[var(--tp-subtext)] transition-colors hover:bg-[var(--tp-bg-subtle)] hover:text-[var(--tp-text)] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default TypingArena;
