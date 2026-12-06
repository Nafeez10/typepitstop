import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { clampValue } from './colorHelpers';
import type {
  ItemRect,
  PillNavEngine,
  PillNavHoverEffect,
  PillNavIndicator,
  PillSpringState,
} from './types';

interface EngineSettings {
  hoverEffect: PillNavHoverEffect;
  indicator: PillNavIndicator;
  activeIndex: number;
  bounce: number;
  stretch: number;
}

interface UsePillNavEngineParams {
  rootRef: RefObject<HTMLElement | null>;
  trackRef: RefObject<HTMLDivElement | null>;
  glideRef: RefObject<HTMLSpanElement | null>;
  inkRef: RefObject<HTMLDivElement | null>;
  dotRef: RefObject<HTMLSpanElement | null>;
  slotRefs: MutableRefObject<(HTMLLIElement | null)[]>;
  slideRef: MutableRefObject<boolean>;
  collapsed: boolean;
  itemCount: number;
  settings: EngineSettings;
}

export const usePillNavEngine = ({
  rootRef,
  trackRef,
  glideRef,
  inkRef,
  dotRef,
  slotRefs,
  slideRef,
  collapsed,
  itemCount,
  settings,
}: UsePillNavEngineParams): MutableRefObject<PillNavEngine | null> => {
  const engineRef = useRef<PillNavEngine | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return undefined;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const springState: PillSpringState = {
      leftEdge: 0,
      rightEdge: 0,
      leftVelocity: 0,
      rightVelocity: 0,
      alpha: 0,
      pop: 1,
      press: 1,
      pressVelocity: 0,
      dotX: 0,
      dotVelocity: 0,
      dotAlpha: 0,
      hoverIndex: -1,
      focusVisible: false,
      sliding: false,
      pressing: false,
      waiting: slideRef.current && !prefersReducedMotion,
    };
    slideRef.current = false;

    const rects: ItemRect[] = [];
    let trackWidth = 0;
    let trackHeight = 0;
    let frameId = 0;
    let lastTimestamp = 0;

    const measureSlots = () => {
      const trackElement = trackRef.current;
      if (!trackElement) {
        return;
      }
      trackWidth = trackElement.offsetWidth;
      trackHeight = trackElement.offsetHeight;
      slotRefs.current.forEach((slot, index) => {
        if (!slot) {
          return;
        }
        rects[index] = { left: slot.offsetLeft, width: slot.offsetWidth };
        const reach =
          Math.ceil(2 * Math.sqrt((slot.offsetWidth / 2) ** 2 + slot.offsetHeight ** 2)) + 2;
        slot.style.setProperty('--pn-fill', `${reach}px`);
      });
    };

    const resolveGlideIndex = (): number => {
      const currentSettings = settingsRef.current;
      if (currentSettings.hoverEffect === 'fill') {
        return -1;
      }
      if (currentSettings.hoverEffect === 'glide' && springState.hoverIndex >= 0) {
        return springState.hoverIndex;
      }
      return currentSettings.indicator === 'pill' ? currentSettings.activeIndex : -1;
    };

    const syncAttributes = () => {
      const currentSettings = settingsRef.current;
      slotRefs.current.forEach((slot, index) => {
        if (!slot) {
          return;
        }
        const hovered = springState.hoverIndex === index;
        slot.toggleAttribute('data-lit', hovered);
        slot.toggleAttribute('data-hover', hovered && currentSettings.hoverEffect === 'fill');
      });
      root.toggleAttribute(
        'data-focus',
        springState.focusVisible && springState.hoverIndex >= 0,
      );
      root.toggleAttribute(
        'data-dot-lit',
        currentSettings.hoverEffect === 'fill' &&
          springState.hoverIndex >= 0 &&
          springState.hoverIndex === currentSettings.activeIndex,
      );
    };

    const renderFrame = () => {
      const glideElement = glideRef.current;
      const inkElement = inkRef.current;
      const dotElement = dotRef.current;
      const width = Math.max(0, springState.rightEdge - springState.leftEdge);
      const scale = springState.press * springState.pop;
      const targetRect = rects[resolveGlideIndex()];
      const squash = targetRect
        ? 1 - clampValue((width / Math.max(targetRect.width, 1) - 1) * 0.3, 0, 0.14)
        : 1;

      if (glideElement) {
        glideElement.style.width = `${width}px`;
        glideElement.style.transform = `translate3d(${springState.leftEdge}px, 0, 0) scale(${scale}, ${scale * squash})`;
        glideElement.style.opacity = `${springState.alpha}`;
      }
      if (inkElement) {
        const halfWidth = (width * scale) / 2;
        const center = (springState.leftEdge + springState.rightEdge) / 2;
        const inset = (trackHeight * (1 - scale * squash)) / 2;
        inkElement.style.clipPath = `inset(${inset}px ${trackWidth - center - halfWidth}px ${inset}px ${center - halfWidth}px round ${trackHeight / 2}px)`;
        inkElement.style.opacity = `${springState.alpha}`;
      }
      if (dotElement) {
        const velocityStretch = clampValue(Math.abs(springState.dotVelocity) / 700, 0, 2.2);
        dotElement.style.transform = `translate3d(${springState.dotX}px, 0, 0) scaleX(${1 + velocityStretch})`;
        dotElement.style.opacity = `${springState.dotAlpha}`;
      }
    };

    const stepFrame = (timestamp: number) => {
      frameId = 0;
      const currentSettings = settingsRef.current;
      const deltaSeconds = lastTimestamp
        ? Math.min(0.05, (timestamp - lastTimestamp) / 1000)
        : 1 / 60;
      lastTimestamp = timestamp;

      const targetRect = rects[resolveGlideIndex()];
      const dampingRatio = 1 - 0.55 * currentSettings.bounce;
      const baseStiffness = 520;
      let isAnimating = false;

      if (targetRect && !springState.waiting) {
        const targetLeft = targetRect.left;
        const targetRight = targetRect.left + targetRect.width;

        if (springState.alpha < 0.02 && !springState.sliding) {
          springState.leftEdge = targetLeft;
          springState.rightEdge = targetRight;
          springState.leftVelocity = 0;
          springState.rightVelocity = 0;
          springState.pop = 0.9;
        }

        if (prefersReducedMotion) {
          springState.leftEdge = targetLeft;
          springState.rightEdge = targetRight;
          springState.leftVelocity = 0;
          springState.rightVelocity = 0;
        } else {
          const direction = Math.sign(
            (targetLeft + targetRight) / 2 -
              (springState.leftEdge + springState.rightEdge) / 2,
          );
          const leadStiffness = baseStiffness * (1 + 0.9 * currentSettings.stretch);
          const trailStiffness = baseStiffness * (1 - 0.5 * currentSettings.stretch);
          const leftStiffness =
            direction < 0 ? leadStiffness : direction > 0 ? trailStiffness : baseStiffness;
          const rightStiffness =
            direction > 0 ? leadStiffness : direction < 0 ? trailStiffness : baseStiffness;
          const subSteps = Math.ceil(deltaSeconds / (1 / 240));
          const stepDelta = deltaSeconds / subSteps;

          for (let stepIndex = 0; stepIndex < subSteps; stepIndex += 1) {
            springState.leftVelocity +=
              (-leftStiffness * (springState.leftEdge - targetLeft) -
                2 * dampingRatio * Math.sqrt(leftStiffness) * springState.leftVelocity) *
              stepDelta;
            springState.leftEdge += springState.leftVelocity * stepDelta;

            springState.rightVelocity +=
              (-rightStiffness * (springState.rightEdge - targetRight) -
                2 * dampingRatio * Math.sqrt(rightStiffness) * springState.rightVelocity) *
              stepDelta;
            springState.rightEdge += springState.rightVelocity * stepDelta;
          }
        }

        springState.alpha +=
          (1 - springState.alpha) *
          (prefersReducedMotion ? 1 : 1 - Math.exp(-deltaSeconds / 0.06));
        isAnimating =
          Math.abs(springState.leftEdge - targetLeft) > 0.05 ||
          Math.abs(springState.rightEdge - targetRight) > 0.05 ||
          Math.abs(springState.leftVelocity) > 0.5 ||
          Math.abs(springState.rightVelocity) > 0.5 ||
          springState.alpha < 0.999;
        if (!isAnimating) {
          springState.sliding = false;
        }
      } else {
        springState.alpha +=
          (0 - springState.alpha) *
          (prefersReducedMotion ? 1 : 1 - Math.exp(-deltaSeconds / 0.07));
        if (springState.alpha > 0.002) {
          isAnimating = true;
        } else {
          springState.alpha = 0;
        }
      }

      springState.pop +=
        (1 - springState.pop) *
        (prefersReducedMotion ? 1 : 1 - Math.exp(-deltaSeconds / 0.09));
      if (Math.abs(1 - springState.pop) > 0.001) {
        isAnimating = true;
      }

      const pressTarget = springState.pressing ? 0.95 : 1;
      if (prefersReducedMotion) {
        springState.press = pressTarget;
        springState.pressVelocity = 0;
      } else {
        springState.pressVelocity +=
          (-700 * (springState.press - pressTarget) - 30 * springState.pressVelocity) *
          deltaSeconds;
        springState.press += springState.pressVelocity * deltaSeconds;
      }
      if (
        Math.abs(springState.press - pressTarget) > 0.0005 ||
        Math.abs(springState.pressVelocity) > 0.01
      ) {
        isAnimating = true;
      }

      const dotTarget =
        currentSettings.indicator === 'dot' ? (rects[currentSettings.activeIndex] ?? null) : null;
      if (dotTarget && !springState.waiting) {
        const dotCenter = dotTarget.left + dotTarget.width / 2;
        if (springState.dotAlpha < 0.02) {
          springState.dotX = dotCenter;
          springState.dotVelocity = 0;
        }
        if (prefersReducedMotion) {
          springState.dotX = dotCenter;
          springState.dotVelocity = 0;
        } else {
          const dotStiffness = 360;
          const subSteps = Math.ceil(deltaSeconds / (1 / 240));
          const stepDelta = deltaSeconds / subSteps;
          for (let stepIndex = 0; stepIndex < subSteps; stepIndex += 1) {
            springState.dotVelocity +=
              (-dotStiffness * (springState.dotX - dotCenter) -
                2 *
                  (1 - 0.5 * currentSettings.bounce) *
                  Math.sqrt(dotStiffness) *
                  springState.dotVelocity) *
              stepDelta;
            springState.dotX += springState.dotVelocity * stepDelta;
          }
        }
        springState.dotAlpha +=
          (1 - springState.dotAlpha) *
          (prefersReducedMotion ? 1 : 1 - Math.exp(-deltaSeconds / 0.1));
        if (
          Math.abs(springState.dotX - dotCenter) > 0.05 ||
          Math.abs(springState.dotVelocity) > 0.5 ||
          springState.dotAlpha < 0.999
        ) {
          isAnimating = true;
        }
      } else {
        springState.dotAlpha +=
          (0 - springState.dotAlpha) *
          (prefersReducedMotion ? 1 : 1 - Math.exp(-deltaSeconds / 0.1));
        if (springState.dotAlpha > 0.002) {
          isAnimating = true;
        } else {
          springState.dotAlpha = 0;
        }
      }

      renderFrame();
      if (isAnimating) {
        frameId = requestAnimationFrame(stepFrame);
      }
    };

    const wakeLoop = () => {
      if (!frameId) {
        lastTimestamp = 0;
        frameId = requestAnimationFrame(stepFrame);
      }
    };

    const engine: PillNavEngine = {
      enter: (index, event) => {
        if (event?.pointerType === 'touch') {
          return;
        }
        springState.hoverIndex = index;
        springState.focusVisible = false;
        syncAttributes();
        wakeLoop();
      },
      leave: () => {
        if (springState.focusVisible) {
          return;
        }
        springState.hoverIndex = -1;
        syncAttributes();
        wakeLoop();
      },
      focus: (index, event) => {
        const target = event?.target;
        const visible =
          target instanceof Element &&
          typeof target.matches === 'function' &&
          target.matches(':focus-visible');
        springState.focusVisible = visible;
        springState.hoverIndex = visible ? index : springState.hoverIndex;
        syncAttributes();
        wakeLoop();
      },
      blur: () => {
        if (!springState.focusVisible) {
          return;
        }
        springState.focusVisible = false;
        springState.hoverIndex = -1;
        syncAttributes();
        wakeLoop();
      },
      press: (event) => {
        if (event && event.button > 0) {
          return;
        }
        springState.pressing = true;
        wakeLoop();
      },
      release: () => {
        if (!springState.pressing) {
          return;
        }
        springState.pressing = false;
        wakeLoop();
      },
      refresh: () => {
        measureSlots();
        syncAttributes();
        wakeLoop();
      },
    };
    engineRef.current = engine;

    measureSlots();
    syncAttributes();
    renderFrame();
    wakeLoop();

    let waitTimerId = 0;
    if (springState.waiting) {
      springState.leftEdge = 0;
      springState.rightEdge = 0;
      waitTimerId = window.setTimeout(() => {
        springState.waiting = false;
        if (resolveGlideIndex() >= 0) {
          springState.alpha = 1;
          springState.sliding = true;
        }
        wakeLoop();
      }, 420);
    }

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
      observer = new ResizeObserver(() => {
        measureSlots();
        renderFrame();
        wakeLoop();
      });
      observer.observe(trackRef.current);
    }

    document.fonts?.ready?.then(() => engine.refresh()).catch(() => undefined);
    window.addEventListener('pointerup', engine.release);
    window.addEventListener('pointercancel', engine.release);

    return () => {
      cancelAnimationFrame(frameId);
      window.clearTimeout(waitTimerId);
      observer?.disconnect();
      window.removeEventListener('pointerup', engine.release);
      window.removeEventListener('pointercancel', engine.release);
      engineRef.current = null;
    };
  }, [collapsed, itemCount, rootRef, trackRef, glideRef, inkRef, dotRef, slotRefs, slideRef]);

  useEffect(() => {
    engineRef.current?.refresh();
  });

  return engineRef;
};

