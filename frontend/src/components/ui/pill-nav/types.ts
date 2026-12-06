import type {
  CSSProperties,
  ElementType,
  FocusEvent as ReactFocusEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react';

export interface PillNavItem {
  label: string;
  href?: string;
  icon?: ReactNode;
  ariaLabel?: string;
}

export type PillNavTheme = 'tp' | 'dark' | 'light';
export type PillNavLayout = 'split' | 'joined';
export type PillNavSize = 'sm' | 'md' | 'lg';
export type PillNavSurface = 'glass' | 'solid' | 'none';
export type PillNavItemStyle = 'pill' | 'plain';
export type PillNavHoverEffect = 'fill' | 'glide' | 'none';
export type PillNavIndicator = 'dot' | 'pill' | 'none';
export type PillNavCollapse = 'auto' | 'always' | 'never';

export interface PillNavProps {
  logo?: string | ReactNode;
  logoAlt?: string;
  logoHref?: string;
  items?: readonly PillNavItem[];
  activeHref?: string;
  defaultActiveIndex?: number;
  onItemClick?: (item: PillNavItem, index: number, event: ReactMouseEvent<HTMLElement>) => void;
  linkComponent?: ElementType;
  theme?: PillNavTheme;
  layout?: PillNavLayout;
  size?: PillNavSize;
  surface?: PillNavSurface;
  itemStyle?: PillNavItemStyle;
  hoverEffect?: PillNavHoverEffect;
  indicator?: PillNavIndicator;
  highlightColor?: string;
  highlightTextColor?: string;
  barColor?: string;
  textColor?: string;
  bounce?: number;
  stretch?: number;
  intro?: boolean;
  collapse?: PillNavCollapse;
  onMenuToggle?: (open: boolean) => void;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

export interface PillLinkRenderProps {
  className: string;
  'aria-current'?: 'page';
  'aria-label'?: string;
  tabIndex?: number;
  onClick?: (event: ReactMouseEvent<HTMLElement>) => void;
}

export interface PillNavEngine {
  enter: (index: number, event?: ReactPointerEvent) => void;
  leave: () => void;
  focus: (index: number, event?: ReactFocusEvent) => void;
  blur: () => void;
  press: (event?: ReactPointerEvent) => void;
  release: () => void;
  refresh: () => void;
}

export interface ItemRect {
  left: number;
  width: number;
}

export interface PillSpringState {
  leftEdge: number;
  rightEdge: number;
  leftVelocity: number;
  rightVelocity: number;
  alpha: number;
  pop: number;
  press: number;
  pressVelocity: number;
  dotX: number;
  dotVelocity: number;
  dotAlpha: number;
  hoverIndex: number;
  focusVisible: boolean;
  sliding: boolean;
  pressing: boolean;
  waiting: boolean;
}

