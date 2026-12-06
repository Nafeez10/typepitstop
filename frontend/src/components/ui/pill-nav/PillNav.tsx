import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import PillNavItemSlot from './PillNavItemSlot';
import PillNavMobilePanel from './PillNavMobilePanel';
import { buildPillNavVars } from './colorHelpers';
import { DEFAULT_PILL_NAV_ITEMS, PILL_NAV_CLASSES } from './constants';
import type { PillNavItem, PillNavProps } from './types';
import { usePillNavCollapseAndIntro } from './usePillNavCollapseAndIntro';
import { usePillNavEngine } from './usePillNavEngine';

const PillNav = ({
  logo,
  logoAlt = 'Logo',
  logoHref = '#',
  items = DEFAULT_PILL_NAV_ITEMS,
  activeHref,
  defaultActiveIndex = 0,
  onItemClick,
  linkComponent: LinkComponentProp = 'a',
  theme = 'tp',
  layout = 'split',
  size = 'md',
  surface = 'glass',
  itemStyle = 'pill',
  hoverEffect = 'glide',
  indicator = 'pill',
  highlightColor,
  highlightTextColor,
  barColor,
  textColor,
  bounce = 0.3,
  stretch = 0.5,
  intro = true,
  collapse = 'auto',
  onMenuToggle,
  ariaLabel = 'Main',
  className = '',
  style,
}: PillNavProps) => {
  const ResolvedLink = LinkComponentProp as unknown as React.FC<Record<string, unknown>>;
  const panelId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const logoRef = useRef<HTMLSpanElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const measureListRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLLIElement | null)[]>([]);
  const introRef = useRef(intro);
  const slideRef = useRef(false);
  const pendingRef = useRef<boolean | null>(null);

  const [selectedIndex, setSelectedIndex] = useState(defaultActiveIndex);
  const [collapsed, setCollapsed] = useState(collapse === 'always');
  const [open, setOpen] = useState(false);
  const [panelShown, setPanelShown] = useState(false);

  const isControlled = activeHref !== undefined;
  const activeIndex = isControlled
    ? items.findIndex((item) => item.href === activeHref)
    : selectedIndex;
  const isJoined = layout === 'joined';
  const hasLogo = Boolean(logo);
  const isFillEffect = hoverEffect === 'fill';
  const isGlideVisible = !isFillEffect && (hoverEffect === 'glide' || indicator === 'pill');

  const vars = buildPillNavVars({
    theme,
    size,
    surface,
    barColor,
    textColor,
    highlightColor,
    highlightTextColor,
  });

  const engineRef = usePillNavEngine({
    rootRef,
    trackRef,
    glideRef,
    inkRef,
    dotRef,
    slotRefs,
    slideRef,
    collapsed,
    itemCount: items.length,
    settings: {
      hoverEffect,
      indicator,
      activeIndex,
      bounce: Math.min(1, Math.max(0, bounce)),
      stretch: Math.min(1, Math.max(0, stretch)),
    },
  });

  usePillNavCollapseAndIntro({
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
    joined: isJoined,
    hasLogo,
    size,
    open,
    panelShown,
    setCollapsed,
    setOpen,
    setPanelShown,
  });

  const spinLogo = (event: ReactPointerEvent) => {
    const mark = markRef.current;
    if (
      !mark ||
      event.pointerType === 'touch' ||
      typeof mark.animate !== 'function' ||
      (typeof mark.getAnimations === 'function' && mark.getAnimations().length > 0)
    ) {
      return;
    }
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    mark.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
      duration: 900,
      easing: 'cubic-bezier(0.65, 0, 0.25, 1)',
    });
  };

  const selectItem = (item: PillNavItem, index: number, event: ReactMouseEvent<HTMLElement>) => {
    onItemClick?.(item, index, event);
    if (!isControlled) {
      setSelectedIndex(index);
    }
  };

  const toggleMenu = () => {
    const nextOpen = !open;
    if (nextOpen) {
      setPanelShown(true);
    }
    setOpen(nextOpen);
    onMenuToggle?.(nextOpen);
  };

  return (
    <nav
      ref={rootRef}
      className={[PILL_NAV_CLASSES.root, isJoined ? PILL_NAV_CLASSES.surface : '', className]
        .filter(Boolean)
        .join(' ')}
      data-layout={layout}
      data-items={itemStyle}
      data-collapsed={collapsed ? '' : undefined}
      data-open={open ? '' : undefined}
      data-panel={panelShown ? '' : undefined}
      style={{ ...vars, ...style } as CSSProperties}
      aria-label={ariaLabel}
    >
      {logo && (
        <span
          ref={logoRef}
          className={[PILL_NAV_CLASSES.logo, isJoined ? '' : PILL_NAV_CLASSES.surface]
            .filter(Boolean)
            .join(' ')}
        >
          <ResolvedLink
            href={logoHref}
            className={PILL_NAV_CLASSES.logoLink}
            aria-label={logoAlt}
            onPointerEnter={spinLogo}
          >
            <span ref={markRef} className={PILL_NAV_CLASSES.mark}>
              {typeof logo === 'string' ? <img src={logo} alt="" draggable={false} /> : logo}
            </span>
          </ResolvedLink>
          {!isJoined && <span className={PILL_NAV_CLASSES.rim} />}
        </span>
      )}

      {!collapsed && (
        <div
          ref={barRef}
          className={[PILL_NAV_CLASSES.bar, isJoined ? '' : PILL_NAV_CLASSES.surface]
            .filter(Boolean)
            .join(' ')}
        >
          <div
            ref={trackRef}
            className={PILL_NAV_CLASSES.track}
            onPointerLeave={() => engineRef.current?.leave()}
          >
            <ul className={PILL_NAV_CLASSES.list}>
              {items.map((item, index) => (
                <PillNavItemSlot
                  key={`${item.label}-${index}`}
                  item={item}
                  index={index}
                  isActive={index === activeIndex}
                  isFillEffect={isFillEffect}
                  isPillIndicator={indicator === 'pill'}
                  linkComponent={LinkComponentProp as ElementType}
                  slotRef={(element) => {
                    slotRefs.current[index] = element;
                  }}
                  onPointerEnter={(event) => engineRef.current?.enter(index, event)}
                  onPointerDown={(event) => engineRef.current?.press(event)}
                  onFocus={(event) => engineRef.current?.focus(index, event)}
                  onBlur={() => engineRef.current?.blur()}
                  onClick={(event) => selectItem(item, index, event)}
                />
              ))}
            </ul>
            {isGlideVisible && (
              <span ref={glideRef} className={PILL_NAV_CLASSES.glide} aria-hidden="true" />
            )}
            {isGlideVisible && (
              <div ref={inkRef} className={PILL_NAV_CLASSES.ink} aria-hidden="true">
                {items.map((item, index) => (
                  <span key={`${item.label}-${index}`} className={PILL_NAV_CLASSES.inkItem}>
                    {item.icon}
                    {item.label}
                  </span>
                ))}
              </div>
            )}
            {indicator === 'dot' && (
              <span ref={dotRef} className={PILL_NAV_CLASSES.dot} aria-hidden="true" />
            )}
          </div>
          {!isJoined && <span className={PILL_NAV_CLASSES.rim} />}
        </div>
      )}

      {collapsed && (
        <button
          ref={toggleRef}
          type="button"
          className={[
            PILL_NAV_CLASSES.toggle,
            isJoined ? PILL_NAV_CLASSES.toggleBare : PILL_NAV_CLASSES.surface,
          ].join(' ')}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={toggleMenu}
        >
          <span className={PILL_NAV_CLASSES.burger} aria-hidden="true">
            <span className={PILL_NAV_CLASSES.lineTop} />
            <span className={PILL_NAV_CLASSES.lineBottom} />
          </span>
          {!isJoined && <span className={PILL_NAV_CLASSES.rim} />}
        </button>
      )}

      {collapsed && panelShown && (
        <PillNavMobilePanel
          panelId={panelId}
          panelRef={panelRef}
          items={items}
          activeIndex={activeIndex}
          open={open}
          linkComponent={LinkComponentProp as ElementType}
          onSelectItem={(item, index, event) => {
            selectItem(item, index, event);
            setOpen(false);
            onMenuToggle?.(false);
          }}
        />
      )}

      <div ref={measureRef} className={PILL_NAV_CLASSES.measure} aria-hidden="true">
        <div ref={measureListRef} className={PILL_NAV_CLASSES.list}>
          {items.map((item, index) => (
            <span key={`${item.label}-${index}`} className={PILL_NAV_CLASSES.inkItem}>
              {item.icon}
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {isJoined && <span className={PILL_NAV_CLASSES.rootRim} />}
    </nav>
  );
};

export default PillNav;

