/**
 * Select —— 基于 Ark UI Select 的轻量封装，兼容 antd 常用 API。
 */
import { Select as ArkSelect, createListCollection } from '@ark-ui/react/select';
import { type CSSProperties, type ReactNode, useMemo } from 'react';
import { cn } from '../utils/cn';
import './select.css';

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SelectProps {
  value?: string;
  defaultValue?: string;
  options?: SelectOption[];
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  onChange?: (value: string) => void;
}

export const Select = ({
  value,
  defaultValue,
  options = [],
  disabled,
  placeholder,
  className,
  style,
  onChange,
}: SelectProps) => {
  const collection = useMemo(
    () =>
      createListCollection({
        items: options.map(option => ({
          value: option.value,
          label: option.label,
          disabled: option.disabled,
        })),
      }),
    [options]
  );

  return (
    <ArkSelect.Root
      className={cn('ydl-select', className)}
      style={style}
      collection={collection}
      value={value ? [value] : undefined}
      defaultValue={defaultValue ? [defaultValue] : undefined}
      disabled={disabled}
      onValueChange={onChange ? details => onChange(details.value[0] ?? '') : undefined}
    >
      <ArkSelect.Control className="ydl-select__control">
        <ArkSelect.Trigger className="ydl-select__trigger">
          <ArkSelect.ValueText className="ydl-select__value" placeholder={placeholder} />
          <ArkSelect.Indicator className="ydl-select__indicator">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </ArkSelect.Indicator>
        </ArkSelect.Trigger>
      </ArkSelect.Control>
      <ArkSelect.Positioner>
        <ArkSelect.Content className="ydl-select__content">
          <ArkSelect.List className="ydl-select__list">
            {collection.items.map(item => (
              <ArkSelect.Item key={item.value} item={item} className="ydl-select__item">
                <ArkSelect.ItemText>{item.label}</ArkSelect.ItemText>
                <ArkSelect.ItemIndicator className="ydl-select__item-indicator">✓</ArkSelect.ItemIndicator>
              </ArkSelect.Item>
            ))}
          </ArkSelect.List>
        </ArkSelect.Content>
      </ArkSelect.Positioner>
      <ArkSelect.HiddenSelect />
    </ArkSelect.Root>
  );
};

export { ArkSelect as SelectPrimitive };
