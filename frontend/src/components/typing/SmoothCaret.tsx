import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { CaretStyle } from '@/types';

export type SmoothCaretSpeed = 'off' | 'slow' | 'medium' | 'fast';

interface Props {
  trackRef: RefObject<HTMLDivElement | null>;
  wordIndex: number;
  charIndex: number;
  visible: boolean;
  caretStyle: CaretStyle;
  smoothSpeed: SmoothCaretSpeed;
}

const SPEED_DURATION_MS: Record<SmoothCaretSpeed, number> = {
  off: 0,
  slow: 130,
  medium: 85,
  fast: 50,
};

const SmoothCaret = ({
  trackRef,
  wordIndex,
  charIndex,
  visible,
  caretStyle,
  smoothSpeed,
}: Props) => {
  const [coords, setCoords] = useState<{ x: number; y: number; width: number; height: number }>({
    x: 0,
    y: 4,
    width: 2.5,
    height: 30,
  });
  const [isBlinking, setIsBlinking] = useState(true);
  const idleBlinkTimerRef = useRef<number | null>(null);

  const measureCaretPosition = useCallback(() => {
    const trackElement = trackRef.current;
    if (!trackElement) {
      return;
    }

    const activeWordElement = trackElement.querySelector<HTMLElement>(
      `[data-word-index="${wordIndex}"]`,
    );
    if (!activeWordElement) {
      return;
    }

    const charElements = activeWordElement.querySelectorAll<HTMLElement>('[data-char-index]');
    const targetCharElement = charElements[charIndex] ?? null;

    if (targetCharElement) {
      setCoords({
        x: activeWordElement.offsetLeft + targetCharElement.offsetLeft,
        y: activeWordElement.offsetTop + targetCharElement.offsetTop + 4,
        width: Math.max(targetCharElement.offsetWidth, 12),
        height: Math.max(targetCharElement.offsetHeight - 8, 24),
      });
      return;
    }

    const lastCharElement =
      charElements.length > 0 ? charElements[charElements.length - 1] ?? null : null;
    const trailingOffsetLeft = lastCharElement
      ? lastCharElement.offsetLeft + lastCharElement.offsetWidth
      : activeWordElement.offsetWidth;
    const referenceTop = lastCharElement ? lastCharElement.offsetTop : 0;
    const referenceHeight = lastCharElement
      ? Math.max(lastCharElement.offsetHeight - 8, 24)
      : 28;

    setCoords({
      x: activeWordElement.offsetLeft + trailingOffsetLeft,
      y: activeWordElement.offsetTop + referenceTop + 4,
      width: 14,
      height: referenceHeight,
    });
  }, [charIndex, trackRef, wordIndex]);

  useLayoutEffect(() => {
    measureCaretPosition();

    setIsBlinking(false);
    if (idleBlinkTimerRef.current !== null) {
      window.clearTimeout(idleBlinkTimerRef.current);
    }
    idleBlinkTimerRef.current = window.setTimeout(() => {
      setIsBlinking(true);
    }, 500);
  }, [measureCaretPosition]);

  useEffect(() => {
    const trackElement = trackRef.current;
    if (!trackElement) {
      return;
    }

    const observer = new ResizeObserver(() => {
      measureCaretPosition();
    });
    observer.observe(trackElement);

    let active = true;
    void document.fonts?.ready.then(() => {
      if (active) {
        measureCaretPosition();
      }
    });

    return () => {
      active = false;
      observer.disconnect();
      if (idleBlinkTimerRef.current !== null) {
        window.clearTimeout(idleBlinkTimerRef.current);
      }
    };
  }, [measureCaretPosition, trackRef]);

  if (!visible) {
    return null;
  }

  const transitionMs = SPEED_DURATION_MS[smoothSpeed];
  const isBlock = caretStyle === 'block';
  const isUnderline = caretStyle === 'underline';

  return (
    <span
      aria-hidden="true"
      style={{
        transform: `translate3d(${coords.x}px, ${isUnderline ? coords.y + coords.height - 3 : coords.y}px, 0)`,
        width: isBlock || isUnderline ? `${coords.width}px` : '2.5px',
        height: isUnderline ? '3px' : `${coords.height}px`,
        transitionDuration: `${transitionMs}ms`,
      }}
      className={`tp-caret pointer-events-none absolute top-0 left-0 z-20 rounded-full transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isBlock ? 'bg-[var(--tp-accent)] opacity-30' : 'bg-[var(--tp-accent)]'
      } ${isBlinking && !isBlock ? 'tp-caret-blink' : ''}`}
    />
  );
};

export default SmoothCaret;

