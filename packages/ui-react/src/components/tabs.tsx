/**
 * Tabs —— 基于 Ark UI Tabs 的轻量封装，兼容 antd Tabs 常用 API。
 */
import { Tabs as ArkTabs } from '@ark-ui/react/tabs';
import { type CSSProperties, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import './tabs.css';

export interface TabsItem {
  key: string;
  label: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items?: TabsItem[];
  activeKey?: string;
  defaultActiveKey?: string;
  className?: string;
  style?: CSSProperties;
  onChange?: (key: string) => void;
  /** antd 兼容 */
  styles?: {
    content?: CSSProperties;
  };
}

export const Tabs = ({
  items = [],
  activeKey,
  defaultActiveKey,
  className,
  style,
  onChange,
  styles,
}: TabsProps) => {
  const isControlled = activeKey !== undefined;
  const firstKey = items[0]?.key;

  return (
    <ArkTabs.Root
      className={cn('ydl-tabs', className)}
      style={style}
      value={isControlled ? activeKey : undefined}
      defaultValue={!isControlled ? (defaultActiveKey ?? firstKey) : undefined}
      onValueChange={onChange ? details => onChange(details.value) : undefined}
    >
      <ArkTabs.List className="ydl-tabs__list">
        {items.map(item => (
          <ArkTabs.Trigger
            key={item.key}
            value={item.key}
            disabled={item.disabled}
            className="ydl-tabs__trigger"
          >
            {item.label}
          </ArkTabs.Trigger>
        ))}
      </ArkTabs.List>
      <div className="ydl-tabs__content" style={styles?.content}>
        {items.map(item => (
          <ArkTabs.Content key={item.key} value={item.key} className="ydl-tabs__panel">
            {item.children}
          </ArkTabs.Content>
        ))}
      </div>
    </ArkTabs.Root>
  );
};

export { ArkTabs as TabsPrimitive };
