/**
 * Dropdown —— 基于 Ark UI Menu 的轻量下拉菜单。
 */
import { Menu as ArkMenu } from '@ark-ui/react/menu';
import { Portal } from '@ark-ui/react/portal';
import { type CSSProperties, type ReactElement, type ReactNode, Fragment } from 'react';
import { cn } from '../utils/cn';
import './dropdown.css';

export type DropdownPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export interface DropdownMenuItem {
  key: string | number;
  label: ReactNode;
  icon?: ReactNode;
  extra?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  onClick?: () => void;
  children?: DropdownMenuItem[];
}

export interface DropdownProps {
  menu?: {
    items?: Array<DropdownMenuItem | null | undefined>;
    onClick?: (info: { key: string }) => void;
  };
  placement?: DropdownPlacement;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  onOpenChange?: (open: boolean) => void;
  children: ReactElement;
}

const SubmenuChevron = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const defaultPositioning = (placement: DropdownPlacement) => ({
  placement,
  strategy: 'fixed' as const,
  gutter: 4,
});

const DropdownMenuItems = ({
  items,
  onMenuClick,
}: {
  items: DropdownMenuItem[];
  onMenuClick?: (key: string) => void;
}) => (
  <>
    {items.map(item => {
      if (item.children?.length) {
        return (
          <ArkMenu.Root key={item.key} positioning={defaultPositioning('right-start')}>
            <ArkMenu.TriggerItem className="ydl-dropdown__item ydl-dropdown__item--submenu">
              {item.icon ? <span className="ydl-dropdown__item-icon">{item.icon}</span> : null}
              <span className="ydl-dropdown__item-label">{item.label}</span>
              <span className="ydl-dropdown__item-extra">
                <SubmenuChevron />
              </span>
            </ArkMenu.TriggerItem>
            <Portal>
              <ArkMenu.Positioner>
                <ArkMenu.Content className="ydl-dropdown">
                  <DropdownMenuItems items={item.children} onMenuClick={onMenuClick} />
                </ArkMenu.Content>
              </ArkMenu.Positioner>
            </Portal>
          </ArkMenu.Root>
        );
      }

      return (
        <ArkMenu.Item
          key={item.key}
          value={String(item.key)}
          disabled={item.disabled}
          className="ydl-dropdown__item"
          data-danger={item.danger || undefined}
          onSelect={() => {
            item.onClick?.();
            onMenuClick?.(String(item.key));
          }}
        >
          {item.icon ? <span className="ydl-dropdown__item-icon">{item.icon}</span> : null}
          <span className="ydl-dropdown__item-label">{item.label}</span>
          {item.extra ? <span className="ydl-dropdown__item-extra">{item.extra}</span> : null}
        </ArkMenu.Item>
      );
    })}
  </>
);

export const Dropdown = ({
  menu,
  placement = 'bottom-start',
  disabled,
  className,
  style,
  onOpenChange,
  children,
}: DropdownProps) => {
  const items = menu?.items?.filter(Boolean) as DropdownMenuItem[] | undefined;

  if (disabled || !items?.length) {
    return <Fragment>{children}</Fragment>;
  }

  return (
    <ArkMenu.Root
      positioning={defaultPositioning(placement)}
      onOpenChange={onOpenChange ? d => onOpenChange(d.open) : undefined}
    >
      <ArkMenu.Trigger asChild>{children}</ArkMenu.Trigger>
      <Portal>
        <ArkMenu.Positioner>
          <ArkMenu.Content className={cn('ydl-dropdown', className)} style={style}>
            <DropdownMenuItems items={items} onMenuClick={menu?.onClick ? key => menu.onClick?.({ key }) : undefined} />
          </ArkMenu.Content>
        </ArkMenu.Positioner>
      </Portal>
    </ArkMenu.Root>
  );
};

export { ArkMenu as DropdownPrimitive };
