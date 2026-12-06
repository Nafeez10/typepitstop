import { useCallback, useEffect, useState } from 'react';

interface ContainerWidthResult {
  containerRef: (node: HTMLElement | null) => void;
  width: number;
}

export const useContainerWidth = (defaultWidth = 860): ContainerWidthResult => {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState<number>(defaultWidth);

  const containerRef = useCallback((node: HTMLElement | null) => {
    setElement(node);
  }, []);

  useEffect(() => {
    if (!element) {
      return;
    }

    const applyMeasuredWidth = (nextWidth: number) => {
      if (nextWidth > 0) {
        setWidth(Math.max(320, Math.round(nextWidth)));
      }
    };

    const initialRect = element.getBoundingClientRect();
    applyMeasuredWidth(initialRect.width);

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const firstEntry = entries[0];
      if (firstEntry) {
        applyMeasuredWidth(firstEntry.contentRect.width);
      }
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return { containerRef, width };
};

