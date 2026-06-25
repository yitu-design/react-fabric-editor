/**
 * Dropdown —— 基于 Ark UI Menu 的轻量下拉菜单。
 *
 * 当前提供 antd `Dropdown menu={{ items }}` 的常用兼容形态，方便 toolbar
 * 从 antd 渐进迁移；复杂场景可直接使用 `DropdownPrimitive`。
 */
import { Menu as ArkMenu } from '@ark-ui/react/menu';
import { type ReactElement, type ReactNode, Fragment } from 'react';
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
  disabled?: boolean;
  danger?: boolean;
  onClick?: () => void;
}

export interface DropdownProps {
  menu?: {
    items?: Array<DropdownMenuItem | null | undefined>;
  };
  placement?: DropdownPlacement;
  disabled?: boolean;
  className?: string;
  onOpenChange?: (open: boolean) => void;
  children: ReactElement;
}

export const Dropdown = ({
  menu,
  placement = 'bottom-start',
  disabled,
  className,
  onOpenChange,
  children,
}: DropdownProps) => {
  const items = menu?.items?.filter(Boolean) as DropdownMenuItem[] | undefined;

  if (disabled || !items?.length) {
    return <Fragment>{children}</Fragment>;
  }

  return (
    <ArkMenu.Root
      positioning={{ placement }}
      onOpenChange={onOpenChange ? d => onOpenChange(d.open) : undefined}
    >
      <ArkMenu.Trigger asChild>{children}</ArkMenu.Trigger>
      <ArkMenu.Positioner>
        <ArkMenu.Content className={cn('ydl-dropdown', className)}>
          {items.map(item => (
            <ArkMenu.Item
              key={item.key}
              value={String(item.key)}
              disabled={item.disabled}
              className="ydl-dropdown__item"
              data-danger={item.danger || undefined}
              onSelect={item.onClick}
            >
              {item.label}
            </ArkMenu.Item>
          ))}
        </ArkMenu.Content>
      </ArkMenu.Positioner>
    </ArkMenu.Root>
  );
};

export { ArkMenu as DropdownPrimitive };
