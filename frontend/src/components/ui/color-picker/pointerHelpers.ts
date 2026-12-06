import { useCallback, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { clampNumber } from '@/utils/colorMath';
import { PANEL_WIDTH_PX, POPOVER_OFFSET_PX, VIEWPORT_PADDING_PX } from './constants';
import type { PopoverAlign, PopoverCoordinates, PopoverSide } from './types';

export const pointerRatio = (
  element: HTMLElement,
  event: { clientX: number; clientY: number },
): { ratioX: number; ratioY: number } => {
  const rect = element.getBoundingClientRect();
  return {
    ratioX: rect.width === 0 ? 0 : clampNumber((event.clientX - rect.left) / rect.width, 0, 1),
    ratioY: rect.height === 0 ? 0 : clampNumber((event.clientY - rect.top) / rect.height, 0, 1),
  };
};

export const usePointerDrag = (
  onMove: (element: HTMLElement, event: { clientX: number; clientY: number }) => void,
  disabled?: boolean,
) => {
  const [dragging, setDragging] = useState(false);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled || event.button !== 0) {
        return;
      }
      const element = event.currentTarget;
      if (typeof element.setPointerCapture === 'function') {
        element.setPointerCapture(event.pointerId);
      }
      setDragging(true);
      element.focus();
      onMove(element, event);
    },
    [disabled, onMove],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragging) {
        return;
      }
      event.preventDefault();
      onMove(event.currentTarget, event);
    },
    [dragging, onMove],
  );

  const stopDragging = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const element = event.currentTarget;
    if (
      typeof element.hasPointerCapture === 'function' &&
      element.hasPointerCapture(event.pointerId)
    ) {
      element.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  }, []);

  return {
    dragging,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: stopDragging,
      onPointerCancel: stopDragging,
    },
  };
};

export const resolveArrowStep = (
  key: string,
  step: number,
  largeStep: number,
): { deltaX: number; deltaY: number } | null => {
  switch (key) {
    case 'ArrowLeft':
      return { deltaX: -step, deltaY: 0 };
    case 'ArrowRight':
      return { deltaX: step, deltaY: 0 };
    case 'ArrowUp':
      return { deltaX: 0, deltaY: step };
    case 'ArrowDown':
      return { deltaX: 0, deltaY: -step };
    case 'PageUp':
      return { deltaX: largeStep, deltaY: largeStep };
    case 'PageDown':
      return { deltaX: -largeStep, deltaY: -largeStep };
    default:
      return null;
  }
};

export const computePopoverCoordinates = (
  triggerRect: DOMRect,
  panelHeight: number,
  side: PopoverSide,
  align: PopoverAlign,
): PopoverCoordinates => {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = triggerRect.left;
  let top = triggerRect.bottom + POPOVER_OFFSET_PX;

  if (side === 'top') {
    top = triggerRect.top - panelHeight - POPOVER_OFFSET_PX;
  } else if (side === 'left') {
    left = triggerRect.left - PANEL_WIDTH_PX - POPOVER_OFFSET_PX;
    top = triggerRect.top;
  } else if (side === 'right') {
    left = triggerRect.right + POPOVER_OFFSET_PX;
    top = triggerRect.top;
  }

  if (side === 'top' || side === 'bottom') {
    if (align === 'center') {
      left = triggerRect.left + triggerRect.width / 2 - PANEL_WIDTH_PX / 2;
    } else if (align === 'end') {
      left = triggerRect.right - PANEL_WIDTH_PX;
    }

    if (side === 'bottom' && top + panelHeight > viewportHeight - VIEWPORT_PADDING_PX) {
      const flippedTop = triggerRect.top - panelHeight - POPOVER_OFFSET_PX;
      if (flippedTop >= VIEWPORT_PADDING_PX) {
        top = flippedTop;
      }
    } else if (side === 'top' && top < VIEWPORT_PADDING_PX) {
      const flippedBottom = triggerRect.bottom + POPOVER_OFFSET_PX;
      if (flippedBottom + panelHeight <= viewportHeight - VIEWPORT_PADDING_PX) {
        top = flippedBottom;
      }
    }
  }

  const maxLeft = Math.max(VIEWPORT_PADDING_PX, viewportWidth - PANEL_WIDTH_PX - VIEWPORT_PADDING_PX);
  const maxTop = Math.max(VIEWPORT_PADDING_PX, viewportHeight - panelHeight - VIEWPORT_PADDING_PX);

  return {
    left: Math.round(clampNumber(left, VIEWPORT_PADDING_PX, maxLeft)),
    top: Math.round(clampNumber(top, VIEWPORT_PADDING_PX, maxTop)),
  };
};

