/**
 * Slider —— 基于 Ark UI Slider 的轻量封装，兼容 antd 常用 API。
 */
import { Slider as ArkSlider } from '@ark-ui/react/slider';
import { type ReactNode, useMemo } from 'react';
import { cn } from '../utils/cn';
import './slider.css';

export type SliderSize = 'sm' | 'md';

/** 兼容 antd `marks={{ 0: '0', 50: '50%' }}` */
export type SliderMarks = Record<number, ReactNode>;

export interface SliderProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  size?: SliderSize;
  className?: string;
  marks?: SliderMarks;
  onChange?: (value: number) => void;
}

const THUMB_SIZE: Record<SliderSize, { width: number; height: number }> = {
  sm: { width: 12, height: 12 },
  md: { width: 14, height: 14 },
};

export const Slider = ({
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  disabled,
  size = 'md',
  className,
  marks,
  onChange,
}: SliderProps) => {
  const isControlled = value !== undefined;
  const thumbSize = THUMB_SIZE[size];
  const markEntries = useMemo(
    () =>
      marks
        ? Object.entries(marks)
            .map(([markValue, label]) => [Number(markValue), label] as const)
            .sort((a, b) => a[0] - b[0])
        : [],
    [marks]
  );
  const hasMarks = markEntries.length > 0;

  return (
    <ArkSlider.Root
      className={cn('ydl-slider', `ydl-slider--${size}`, className)}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      thumbAlignment="contain"
      thumbSize={thumbSize}
      value={isControlled ? [value] : undefined}
      defaultValue={defaultValue !== undefined ? [defaultValue] : undefined}
      onValueChange={onChange ? details => onChange(details.value[0] ?? min) : undefined}
    >
      <ArkSlider.Control className="ydl-slider__control">
        <ArkSlider.Track className="ydl-slider__track">
          <ArkSlider.Range className="ydl-slider__range" />
        </ArkSlider.Track>
        <ArkSlider.Thumb index={0} className="ydl-slider__thumb" />
      </ArkSlider.Control>
      {hasMarks && (
        <ArkSlider.MarkerGroup className="ydl-slider__marker-group">
          {markEntries.map(([markValue, label]) => (
            <ArkSlider.Marker key={markValue} value={markValue} className="ydl-slider__marker">
              <span className="ydl-slider__mark-indicator" aria-hidden="true" />
              {label != null && label !== '' ? (
                <span className="ydl-slider__mark-label">{label}</span>
              ) : null}
            </ArkSlider.Marker>
          ))}
        </ArkSlider.MarkerGroup>
      )}
    </ArkSlider.Root>
  );
};

export { ArkSlider as SliderPrimitive };
