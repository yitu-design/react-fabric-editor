/**
 * Slider —— 基于 Ark UI Slider 的轻量封装，兼容 antd 常用 API。
 */
import { Slider as ArkSlider } from '@ark-ui/react/slider';
import { cn } from '../utils/cn';
import './slider.css';

export type SliderSize = 'sm' | 'md';

export interface SliderProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  size?: SliderSize;
  className?: string;
  onChange?: (value: number) => void;
}

export const Slider = ({
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  disabled,
  size = 'md',
  className,
  onChange,
}: SliderProps) => {
  const isControlled = value !== undefined;

  return (
    <ArkSlider.Root
      className={cn('ydl-slider', `ydl-slider--${size}`, className)}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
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
    </ArkSlider.Root>
  );
};

export { ArkSlider as SliderPrimitive };
