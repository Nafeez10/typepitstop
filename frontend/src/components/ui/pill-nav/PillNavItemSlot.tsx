import type { ElementType, FocusEvent as ReactFocusEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { PILL_NAV_CLASSES } from './constants';
import type { PillLinkRenderProps, PillNavItem } from './types';

interface Props {
  item: PillNavItem;
  index: number;
  isActive: boolean;
  isFillEffect: boolean;
  isPillIndicator: boolean;
  linkComponent: ElementType;
  slotRef: (element: HTMLLIElement | null) => void;
  onPointerEnter: (event: ReactPointerEvent) => void;
  onPointerDown: (event: ReactPointerEvent) => void;
  onFocus: (event: ReactFocusEvent) => void;
  onBlur: () => void;
  onClick: (event: ReactMouseEvent<HTMLElement>) => void;
}

const renderLinkOrButton = (
  LinkComponent: ElementType,
  item: PillNavItem,
  linkProps: PillLinkRenderProps,
  children: ReactNode,
) => {
  if (!item.href) {
    return (
      <button type="button" {...linkProps}>
        {children}
      </button>
    );
  }
  const ResolvedLink = LinkComponent as unknown as React.FC<Record<string, unknown>>;
  return (
    <ResolvedLink href={item.href} {...linkProps}>
      {children}
    </ResolvedLink>
  );
};

const PillNavItemSlot = ({
  item,
  index,
  isActive,
  isFillEffect,
  isPillIndicator,
  linkComponent,
  slotRef,
  onPointerEnter,
  onPointerDown,
  onFocus,
  onBlur,
  onClick,
}: Props) => {
  const faceContent = (
    <>
      {item.icon}
      {item.label}
    </>
  );

  return (
    <li
      ref={slotRef}
      className={PILL_NAV_CLASSES.slot}
      data-on={isFillEffect && isPillIndicator && isActive ? '' : undefined}
      onPointerEnter={onPointerEnter}
      onPointerDown={onPointerDown}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {renderLinkOrButton(
        linkComponent,
        item,
        {
          className: PILL_NAV_CLASSES.item,
          'aria-current': isActive ? 'page' : undefined,
          'aria-label': item.ariaLabel,
          onClick,
        },
        <>
          {isFillEffect && <span className={PILL_NAV_CLASSES.fill} aria-hidden="true" />}
          <span className={PILL_NAV_CLASSES.face}>{faceContent}</span>
          {isFillEffect && (
            <span className={PILL_NAV_CLASSES.faceAlt} aria-hidden="true">
              {faceContent}
            </span>
          )}
        </>,
      )}
    </li>
  );
};

export default PillNavItemSlot;

