import { act, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import InWordsPlayerMarkers from '@/components/race/InWordsPlayerMarkers';
import PercentageRaceTrack from '@/components/race/PercentageRaceTrack';
import { resetRaceTickStore } from '@/hooks/useRaceTickStore';
import { useTypingEngine } from '@/hooks/useTypingEngine';
import { computeConsistency, computeWpmMetrics } from '@/utils/typingMath';

describe('Typing math, engine & dual race indicators', () => {
  it('computes net WPM, raw WPM, accuracy, and consistency', () => {
    const metrics = computeWpmMetrics({
      charCorrect: 150,
      charIncorrect: 5,
      charExtra: 0,
      durationMs: 30_000,
    });

    expect(metrics.wpm).toBe(60);
    expect(metrics.rawWpm).toBe(62);
    expect(metrics.accuracy).toBeCloseTo(96.77, 2);

    expect(
      computeConsistency([
        { second: 1, wpm: 60, rawWpm: 60, errors: 0 },
        { second: 2, wpm: 60, rawWpm: 60, errors: 0 },
      ]),
    ).toBe(100);
  });

  it('advances words, allows backspace on errored prior word, and completes passage', () => {
    const onFinish = vi.fn();
    const words = ['pit', 'stop'];

    const { result } = renderHook(() =>
      useTypingEngine({
        words,
        mode: 'words',
        modeValue: 2,
        onFinish,
      }),
    );

    act(() => {
      result.current.handleInputChange('pxt ');
    });
    expect(result.current.currentWordIndex).toBe(1);
    expect(result.current.currentInput).toBe('');

    // Backspace from empty second word jumps back into errored first word
    act(() => {
      result.current.handleKeyDown('Backspace');
    });
    expect(result.current.currentWordIndex).toBe(0);
    expect(result.current.currentInput).toBe('pxt');

    // Fix first word and complete second word
    act(() => {
      result.current.handleInputChange('pit ');
    });
    act(() => {
      result.current.handleInputChange('stop');
    });

    expect(result.current.status).toBe('finished');
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('renders both In-Words markers and Percentage Race Track indicators from tick store', () => {
    act(() => {
      resetRaceTickStore(
        [
          {
            playerKey: 'user:1',
            displayName: 'AlphaDriver',
            seatIndex: 0,
            wordIndex: 2,
            charIndex: 1,
            progressPct: 40,
            wpm: 88,
            rawWpm: 90,
            accuracy: 98,
            finished: false,
          },
          {
            playerKey: 'guest:2',
            displayName: 'TurboGuest',
            seatIndex: 1,
            wordIndex: 3,
            charIndex: 2,
            progressPct: 65,
            wpm: 102,
            rawWpm: 104,
            accuracy: 99,
            finished: false,
          },
        ],
        'user:1',
      );
    });

    const { unmount } = render(<PercentageRaceTrack selfPlayerKey="user:1" />);
    expect(screen.getByText('AlphaDriver')).toBeInTheDocument();
    expect(screen.getByText('TurboGuest')).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();
    expect(screen.getByText('102 wpm')).toBeInTheDocument();
    unmount();

    const { container } = render(
      <span className="relative">
        <InWordsPlayerMarkers wordIndex={3} wordLength={5} />
      </span>,
    );
    expect(container.textContent).toContain('TU');
  });
});

