/**
 * InputNumber —— 基于 Ark UI NumberInput 的轻量封装，兼容 antd 常用 API。
 */
import { NumberInput as ArkNumberInput } from '@ark-ui/react/number-input';
import { type CSSProperties } from 'react';
import { cn } from '../utils/cn';
import './input-number.css';

export type InputNumberSize = 'sm' | 'md';

export interface InputNumberProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number | null;
  defaultValue?: number;
  disabled?: boolean;
  size?: InputNumberSize;
  className?: string;
  style?: CSSProperties;
  onChange?: (value: number | null) => void;
}

export const InputNumber = ({
  min,
  max,
  step = 1,
  value,
  defaultValue,
  disabled,
  size = 'md',
  className,
  style,
  onChange,
}: InputNumberProps) => {
  const isControlled = value !== undefined;
  const stringValue = value == null ? '' : String(value);

  return (
    <ArkNumberInput.Root
      className={cn('ydl-input-number', `ydl-input-number--${size}`, className)}
      style={style}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      value={isControlled ? stringValue : undefined}
      defaultValue={defaultValue !== undefined ? String(defaultValue) : undefined}
      onValueChange={details => {
        if (!onChange) return;
        const raw = details.value;
        onChange(raw === '' ? null : Number(raw));
      }}
    >
      <ArkNumberInput.Control className="ydl-input-number__control">
        <ArkNumberInput.Input className="ydl-input-number__input" inputMode="decimal" />
      </ArkNumberInput.Control>
    </ArkNumberInput.Root>
  );
};

export { ArkNumberInput as InputNumberPrimitive };
