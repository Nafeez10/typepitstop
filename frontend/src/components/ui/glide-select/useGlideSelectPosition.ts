import { useLayoutEffect, type MutableRefObject, type RefObject } from 'react';
import { MENU_GAP_PX } from './constants';
import { resolveMenuSide } from './selectHelpers';
import type { GlideSelectPhase, GlideSelectPlacement } from './types';

interface PositionParams {
  phase: GlideSelectPhase;
  placement: GlideSelectPlacement;
  selectedIndex: number;
  activeIndex: number | null;
  rowStepPx: number;
  rootRef: RefObject<HTMLDivElement | null>;
  menuRef: RefObject<HTMLDivElement | null>;
  pillRef: RefObject<HTMLSpanElement | null>;
  instantRef: MutableRefObject<boolean>;
  onSideChange: (nextSide: GlideSelectPlacement) => void;
}

export const useGlideSelectPosition = ({
  phase,
  placement,
  selectedIndex,
  activeIndex,
  rowStepPx,
  rootRef,
  menuRef,
  pillRef,
  instantRef,
  onSideChange,
}: PositionParams): void => {
  useLayoutEffect(() => {
    if (phase !== 'open') {
      return;
    }

    const menuElement = menuRef.current;
    const rootElement = rootRef.current;
    if (!menuElement || !rootElement) {
      return;
    }

    const triggerRect = rootElement.getBoundingClientRect();
    onSideChange(resolveMenuSide(triggerRect, menuElement.offsetHeight, placement, MENU_GAP_PX));

    menuElement.style.transitionDuration = instantRef.current ? '0ms' : '';
    menuElement.dataset.state = 'closed';
    void menuElement.offsetHeight;
    menuElement.dataset.state = 'open';

    const pillElement = pillRef.current;
    if (pillElement) {
      pillElement.style.transition = 'none';
      pillElement.style.transform = `translateY(${Math.max(0, selectedIndex) * rowStepPx}px)`;
      pillElement.style.opacity = '0';
      void pillElement.offsetHeight;
      pillElement.style.transition = '';
    }
    // Intentionally triggers only when entering the open phase to animate pop-in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useLayoutEffect(() => {
    const pillElement = pillRef.current;
    if (!pillElement || phase !== 'open') {
      return;
    }
    if (activeIndex === null) {
      pillElement.style.opacity = '0';
      return;
    }

    const shouldJump = instantRef.current || pillElement.style.opacity !== '1';
    pillElement.style.transitionDuration = shouldJump ? '0ms, 150ms' : '';
    pillElement.style.transform = `translateY(${activeIndex * rowStepPx}px)`;
    pillElement.style.opacity = '1';
    instantRef.current = false;
  }, [activeIndex, phase, rowStepPx, pillRef, instantRef]);
};

