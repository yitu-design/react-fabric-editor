/**
 * InputNumber —— 基于 Ark UI NumberInput 的轻量封装，兼容 antd 常用 API。
 */
import { NumberInput as ArkNumberInput } from '@ark-ui/react/number-input';
import { type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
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
  /** 是否显示右侧步进按钮，默认 true；false 时不渲染步进区 */
  controls?: boolean;
  size?: InputNumberSize;
  /** antd 兼容：输入框左侧前缀 */
  prefix?: ReactNode;
  /** antd 兼容：校验状态 */
  status?: 'error' | 'warning';
  className?: string;
  style?: CSSProperties;
  onChange?: (value: number | null) => void;
  onBlur?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

const HandlerIcon = ({ direction }: { direction: 'up' | 'down' }) => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden focusable="false">
    <path
      d={direction === 'up' ? 'M2 6.5 L5 3.5 L8 6.5' : 'M2 3.5 L5 6.5 L8 3.5'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const InputNumber = ({
  min,
  max,
  step = 1,
  value,
  defaultValue,
  disabled,
  controls = true,
  size = 'md',
  prefix,
  status,
  className,
  style,
  onChange,
  onBlur,
  onKeyDown,
}: InputNumberProps) => {
  const isControlled = value !== undefined;
  const stringValue = value == null ? '' : String(value);

  return (
    <ArkNumberInput.Root
      className={cn(
        'ydl-input-number',
        `ydl-input-number--${size}`,
        controls && 'ydl-input-number--with-controls',
        prefix != null && prefix !== '' && 'ydl-input-number--with-prefix',
        status === 'error' && 'ydl-input-number--error',
        status === 'warning' && 'ydl-input-number--warning',
        className
      )}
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
        {prefix != null && prefix !== '' ? (
          <span className="ydl-input-number__prefix">{prefix}</span>
        ) : null}
        <ArkNumberInput.Input
          className="ydl-input-number__input"
          inputMode="decimal"
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
        {controls && (
          <div className="ydl-input-number__handlers">
            <ArkNumberInput.IncrementTrigger className="ydl-input-number__handler ydl-input-number__handler--up">
              <HandlerIcon direction="up" />
            </ArkNumberInput.IncrementTrigger>
            <ArkNumberInput.DecrementTrigger className="ydl-input-number__handler ydl-input-number__handler--down">
              <HandlerIcon direction="down" />
            </ArkNumberInput.DecrementTrigger>
          </div>
        )}
      </ArkNumberInput.Control>
    </ArkNumberInput.Root>
  );
};

export { ArkNumberInput as InputNumberPrimitive };
