import type { ElementType, MouseEvent as ReactMouseEvent, RefObject } from 'react';
import { PILL_NAV_CLASSES } from './constants';
import type { PillNavItem } from './types';

interface Props {
  panelId: string;
  panelRef: RefObject<HTMLDivElement | null>;
  items: readonly PillNavItem[];
  activeIndex: number;
  open: boolean;
  linkComponent: ElementType;
  onSelectItem: (item: PillNavItem, index: number, event: ReactMouseEvent<HTMLElement>) => void;
}

const PillNavMobilePanel = ({
  panelId,
  panelRef,
  items,
  activeIndex,
  open,
  linkComponent,
  onSelectItem,
}: Props) => {
  const ResolvedLink = linkComponent as unknown as React.FC<Record<string, unknown>>;

  return (
    <div ref={panelRef} id={panelId} className={[PILL_NAV_CLASSES.panel, PILL_NAV_CLASSES.surface].join(' ')}>
      <ul className={PILL_NAV_CLASSES.menu}>
        {items.map((item, index) => {
          const isCurrent = index === activeIndex;
          const sharedProps = {
            className: PILL_NAV_CLASSES.row,
            'aria-current': isCurrent ? ('page' as const) : undefined,
            tabIndex: open ? undefined : -1,
            onClick: (event: ReactMouseEvent<HTMLElement>) => onSelectItem(item, index, event),
          };

          const content = (
            <>
              {item.icon}
              {item.label}
            </>
          );

          return (
            <li key={`${item.label}-${index}`}>
              {item.href ? (
                <ResolvedLink href={item.href} {...sharedProps}>
                  {content}
                </ResolvedLink>
              ) : (
                <button type="button" {...sharedProps}>
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <span className={PILL_NAV_CLASSES.rim} />
    </div>
  );
};

export default PillNavMobilePanel;

