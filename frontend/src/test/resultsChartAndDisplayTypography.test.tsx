import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WpmTimelineChart from '@/components/stats/WpmTimelineChart';
import TestResultsPanel from '@/components/typing/TestResultsPanel';
import type { TypingFinishSnapshot } from '@/hooks/useTypingEngine';

const SAMPLE_TIMELINE = [
  { second: 1, wpm: 72, rawWpm: 75, errors: 0 },
  { second: 2, wpm: 79, rawWpm: 82, errors: 1 },
  { second: 3, wpm: 84, rawWpm: 86, errors: 0 },
];

const SAMPLE_SUMMARY: TypingFinishSnapshot = {
  wpm: 79,
  rawWpm: 82,
  accuracy: 97,
  consistency: 87,
  correctChars: 120,
  incorrectChars: 3,
  extraChars: 1,
  missedChars: 3,
  wordIndex: 25,
  charIndex: 0,
  durationMs: 18_200,
  wpmTimeline: SAMPLE_TIMELINE,
};

describe('Responsive WpmTimelineChart & Unbounded hero results', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses safe fallback viewBox width when ResizeObserver is unavailable', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    render(<WpmTimelineChart timeline={SAMPLE_TIMELINE} />);

    const chartSvg = screen.getByRole('img', { name: /words per minute over time chart/i });
    expect(chartSvg).toHaveAttribute('viewBox', '0 0 860 224');
  });

  it('updates SVG viewBox width dynamically via ResizeObserver to span full container', () => {
    let observedCallback: ResizeObserverCallback | null = null;
    const disconnectSpy = vi.fn();

    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        observedCallback = callback;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = disconnectSpy;
    }

    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    const { unmount } = render(<WpmTimelineChart timeline={SAMPLE_TIMELINE} />);
    const chartSvg = screen.getByRole('img', { name: /words per minute over time chart/i });

    expect(observedCallback).not.toBeNull();
    act(() => {
      observedCallback?.(
        [{ contentRect: { width: 1056 } } as ResizeObserverEntry],
        {} as ResizeObserver,
      );
    });

    expect(chartSvg).toHaveAttribute('viewBox', '0 0 1056 224');

    unmount();
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });

  it('aligns TestResultsPanel to 1220px container and applies font-display on hero figures', () => {
    const { container } = render(
      <TestResultsPanel
        summary={SAMPLE_SUMMARY}
        isAuthenticated={false}
        onRestart={vi.fn()}
      />,
    );

    const wrapper = container.firstElementChild;
    expect(wrapper?.className).toContain('max-w-[1220px]');

    const wpmReadout = screen.getByText('79');
    const accReadout = screen.getByText('97%');
    expect(wpmReadout.className).toContain('font-display');
    expect(accReadout.className).toContain('font-display');
  });
});
