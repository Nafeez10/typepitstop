import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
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
  focusSignal?: number;
  onInputChange: (value: string) => void;
  onKeyDown: (key: string) => void;
  onCompositionStart: () => void;
  onCompositionEnd: (value: string) => void;
  onRestart?: () => void;
}

const LINE_HEIGHT_PX = 44;

const TypingArena = ({
  words,
  currentWordIndex,
  currentInput,
  typedWords,
  status,
  disabled = false,
  showInlineOpponents = false,
  subtitleLabel,
  focusSignal = 0,
  onInputChange,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  onRestart,
}: Props) => {
  const { preferences, isFocusDimmed, notifyTypingKeystroke } = usePreferences();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isFocused, setIsFocused] = useState(true);
  const [trackOffsetPx, setTrackOffsetPx] = useState(0);
  const tabPressedRecentlyRef = useRef(false);

  const focusInput = useCallback(() => {
    if (!disabled && status !== 'finished' && !document.querySelector('dialog[open]')) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [disabled, status]);

  const handleArenaClick = useCallback(() => {
    focusInput();
    if (status === 'running') {
      notifyTypingKeystroke();
    }
  }, [focusInput, notifyTypingKeystroke, status]);

  useEffect(() => {
    focusInput();
  }, [words, disabled, focusInput, focusSignal]);

  useEffect(() => {
    if (disabled || status === 'finished') {
      return;
    }

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (isFocused) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key.length > 1 && event.key !== 'Backspace') {
        return;
      }
      if (document.querySelector('dialog[open]')) {
        return;
      }

      const activeElement = document.activeElement as HTMLElement | null;
      if (
        activeElement &&
        activeElement !== inputRef.current &&
        activeElement.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }

      focusInput();
      notifyTypingKeystroke();
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [disabled, focusInput, isFocused, notifyTypingKeystroke, status]);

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
    <div className="mx-auto flex w-full max-w-[1220px] flex-col items-center">
      {subtitleLabel && (
        <div
          className={`mb-2 flex items-center gap-1.5 text-sm text-[var(--tp-subtext)] transition-opacity duration-300 ${
            isFocusDimmed ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <span>{subtitleLabel}</span>
        </div>
      )}

      <div className="w-full">
        <TypingLiveHud />
      </div>

      <div
        data-typing-arena="true"
        onClick={handleArenaClick}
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
          onChange={(event) => {
            notifyTypingKeystroke();
            onInputChange(event.target.value);
          }}
          onCompositionStart={onCompositionStart}
          onCompositionEnd={(event) => {
            notifyTypingKeystroke();
            onCompositionEnd(event.currentTarget.value);
          }}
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
            if (
              event.key !== 'Escape' &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.altKey
            ) {
              notifyTypingKeystroke();
            }
            onKeyDown(event.key);
          }}
          className="pointer-events-none absolute opacity-0"
        />

        <div
          style={{
            height: `calc(3 * 2.75rem + ${raceHeadroomPx}px)`,
            paddingTop: `${raceHeadroomPx}px`,
          }}
          className="relative w-full overflow-hidden"
        >
          <div
            ref={trackRef}
            style={{
              transform: `translate3d(0, -${trackOffsetPx}px, 0)`,
            }}
            className={`tp-words-track relative flex flex-wrap font-mono-typing text-[1.6rem] sm:text-[1.8rem] md:text-[1.9rem] select-none transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !isFocused && !disabled && status !== 'finished' ? 'opacity-50' : 'opacity-100'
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
          className={`mt-5 rounded-lg p-2.5 text-[var(--tp-subtext)] transition-all duration-300 hover:bg-[var(--tp-bg-subtle)] hover:text-[var(--tp-text)] cursor-pointer ${
            isFocusDimmed ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default TypingArena;
