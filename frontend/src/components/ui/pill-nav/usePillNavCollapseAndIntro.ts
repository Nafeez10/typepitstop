import { useEffect, useLayoutEffect, type MutableRefObject, type RefObject } from 'react';
import { readCssVar } from './colorHelpers';
import { EASE_OUT_CURVE } from './constants';
import type { PillNavCollapse, PillNavSize } from './types';

interface CollapseAndIntroParams {
  rootRef: RefObject<HTMLElement | null>;
  barRef: RefObject<HTMLDivElement | null>;
  logoRef: RefObject<HTMLSpanElement | null>;
  toggleRef: RefObject<HTMLButtonElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  measureRef: RefObject<HTMLDivElement | null>;
  measureListRef: RefObject<HTMLDivElement | null>;
  slotRefs: MutableRefObject<(HTMLLIElement | null)[]>;
  introRef: MutableRefObject<boolean>;
  slideRef: MutableRefObject<boolean>;
  pendingRef: MutableRefObject<boolean | null>;
  collapse: PillNavCollapse;
  collapsed: boolean;
  joined: boolean;
  hasLogo: boolean;
  size: PillNavSize;
  open: boolean;
  panelShown: boolean;
  setCollapsed: (next: boolean) => void;
  setOpen: (next: boolean) => void;
  setPanelShown: (next: boolean) => void;
}

const safeAnimate = (
  element: HTMLElement | null,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null => {
  if (!element || typeof element.animate !== 'function') {
    return null;
  }
  return element.animate(keyframes, options);
};

export const usePillNavCollapseAndIntro = ({
  rootRef,
  barRef,
  logoRef,
  toggleRef,
  panelRef,
  measureRef,
  measureListRef,
  slotRefs,
  introRef,
  slideRef,
  pendingRef,
  collapse,
  collapsed,
  joined,
  hasLogo,
  size,
  open,
  panelShown,
  setCollapsed,
  setOpen,
  setPanelShown,
}: CollapseAndIntroParams): void => {
  useLayoutEffect(() => {
    const root = rootRef.current;
    const measureElement = measureRef.current;
    if (!root || !measureElement) {
      return undefined;
    }

    const evaluateCollapse = () => {
      if (collapse === 'always' || collapse === 'never') {
        setCollapsed(collapse === 'always');
        return;
      }
      const parent = root.parentElement;
      if (!parent) {
        return;
      }
      const parentStyles = getComputedStyle(parent);
      const availableWidth =
        parent.clientWidth -
        (Number.parseFloat(parentStyles.paddingLeft) || 0) -
        (Number.parseFloat(parentStyles.paddingRight) || 0);
      const listWidth = measureListRef.current?.offsetWidth ?? 0;
      const barHeight = readCssVar(root, '--pn-h');
      const pad = readCssVar(root, '--pn-pad');
      const gap = readCssVar(root, '--pn-gap');
      const innerHeight = readCssVar(root, '--pn-inner');
      const neededWidth = joined
        ? pad * 2 + (hasLogo ? innerHeight + 2 : 0) + listWidth
        : (hasLogo ? barHeight + gap : 0) + listWidth + pad * 2;
      const shouldCollapse = neededWidth > availableWidth + 0.5;
      if (introRef.current && shouldCollapse !== collapsed) {
        pendingRef.current = shouldCollapse;
      }
      setCollapsed(shouldCollapse);
    };

    evaluateCollapse();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(evaluateCollapse);
    if (root.parentElement) {
      observer.observe(root.parentElement);
    }
    observer.observe(measureElement);
    return () => observer.disconnect();
  }, [
    collapse,
    collapsed,
    joined,
    hasLogo,
    size,
    rootRef,
    measureRef,
    measureListRef,
    introRef,
    pendingRef,
    setCollapsed,
  ]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !introRef.current) {
      return;
    }
    if (pendingRef.current !== null && pendingRef.current !== collapsed) {
      return;
    }
    pendingRef.current = null;
    introRef.current = false;

    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const popIn = (element: HTMLElement | null, delayMs: number) =>
      safeAnimate(
        element,
        [
          { opacity: 0, transform: 'scale(0.6)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        {
          duration: 700,
          delay: delayMs,
          easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          fill: 'backwards',
        },
      );

    popIn(logoRef.current, 0);
    if (collapsed) {
      popIn(toggleRef.current, 120);
      return;
    }

    slideRef.current = true;
    const revealTarget = joined ? root : barRef.current;
    if (revealTarget) {
      const width = revealTarget.offsetWidth;
      const height = revealTarget.offsetHeight;
      safeAnimate(
        revealTarget,
        [
          { clipPath: `inset(0px ${Math.max(0, width - height)}px 0px 0px round ${height / 2}px)` },
          { clipPath: `inset(0px 0px 0px 0px round ${height / 2}px)` },
        ],
        { duration: 760, delay: 90, easing: EASE_OUT_CURVE, fill: 'backwards' },
      );
    }

    slotRefs.current.forEach((slot, index) => {
      safeAnimate(
        slot,
        [
          { opacity: 0, transform: 'translateX(-10px)' },
          { opacity: 1, transform: 'translateX(0)' },
        ],
        { duration: 560, delay: 200 + index * 50, easing: EASE_OUT_CURVE, fill: 'backwards' },
      );
    });
  }, [collapsed, joined, rootRef, barRef, logoRef, toggleRef, slotRefs, introRef, slideRef, pendingRef]);

  useEffect(() => {
    if (!collapsed && open) {
      setOpen(false);
    }
  }, [collapsed, open, setOpen]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const root = rootRef.current;
    if (!panel || !root) {
      return undefined;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const headerHeight = joined ? root.offsetHeight : (toggleRef.current?.offsetHeight ?? 44);
    const startClip = joined
      ? `inset(0px 0px ${Math.max(0, height - headerHeight)}px 0px round ${headerHeight / 2}px)`
      : `inset(0px 0px ${Math.max(0, height - headerHeight)}px ${Math.max(0, width - headerHeight)}px round ${headerHeight / 2}px)`;
    const endClip = 'inset(0px 0px 0px 0px round 24px)';
    const rows = panel.querySelectorAll('li');
    const animations: Animation[] = [];

    if (open) {
      if (prefersReducedMotion) {
        return undefined;
      }
      const expandAnim = safeAnimate(panel, [{ clipPath: startClip }, { clipPath: endClip }], {
        duration: 560,
        easing: EASE_OUT_CURVE,
      });
      if (expandAnim) {
        animations.push(expandAnim);
      }
      rows.forEach((row, index) => {
        const rowAnim = safeAnimate(
          row,
          [
            { opacity: 0, transform: 'translateY(-8px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 420,
            delay: 90 + index * 40,
            easing: EASE_OUT_CURVE,
            fill: 'backwards',
          },
        );
        if (rowAnim) {
          animations.push(rowAnim);
        }
      });
    } else {
      if (prefersReducedMotion || typeof panel.animate !== 'function') {
        setPanelShown(false);
        return undefined;
      }
      const morphAnim = panel.animate([{ clipPath: endClip }, { clipPath: startClip }], {
        duration: 380,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      });
      morphAnim.onfinish = () => setPanelShown(false);
      animations.push(morphAnim);
      rows.forEach((row) => {
        const fadeOut = safeAnimate(row, [{ opacity: 1 }, { opacity: 0 }], {
          duration: 160,
          fill: 'forwards',
        });
        if (fadeOut) {
          animations.push(fadeOut);
        }
      });
    }

    return () => {
      animations.forEach((animation) => {
        animation.onfinish = null;
        animation.cancel();
      });
    };
  }, [open, panelShown, joined, panelRef, rootRef, toggleRef, setPanelShown]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener('pointerdown', handlePointerDownOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, rootRef, toggleRef, setOpen]);
};

