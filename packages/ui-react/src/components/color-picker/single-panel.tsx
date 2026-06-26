import { ColorPicker as ArkColorPicker, parseColor } from '@ark-ui/react/color-picker';
import { Pipette } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type ColorFormat } from './color-value';
import { cn } from '../../utils/cn';

export interface SingleColorPanelProps {
  value: string;
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  className?: string;
  onChange?: (value: string) => void;
  onChangeComplete?: (value: string) => void;
}

type ArkColorFormat = 'rgba' | 'hsba' | 'hsla';

const toArkFormat = (format?: ColorFormat): ArkColorFormat | undefined => {
  if (format === 'rgb') return 'rgba';
  if (format === 'hsb') return 'hsba';
  return undefined;
};

/**
 * 结构对齐 Ark UI 官方 Basic 示例：
 * Area → SliderGroup(EyeDropper + ChannelSliders) → ChannelInputs
 */
export const SingleColorPanel = ({
  value,
  format,
  defaultFormat = 'rgb',
  className,
  onChange,
  onChangeComplete,
}: SingleColorPanelProps) => {
  const [supportsEyeDropper, setSupportsEyeDropper] = useState(false);

  useEffect(() => {
    setSupportsEyeDropper(typeof window !== 'undefined' && 'EyeDropper' in window);
  }, []);

  const arkFormat = toArkFormat(format ?? defaultFormat);

  return (
    <ArkColorPicker.Root
      className={cn('ydl-color-picker__panel', className)}
      value={parseColor(value)}
      format={toArkFormat(format)}
      defaultFormat={arkFormat ?? 'rgba'}
      inline
      onValueChange={details => onChange?.(details.valueAsString)}
      onValueChangeEnd={details => onChangeComplete?.(details.valueAsString)}
    >
      <ArkColorPicker.Content>
        <ArkColorPicker.Area>
          <ArkColorPicker.AreaBackground />
          <ArkColorPicker.AreaThumb />
        </ArkColorPicker.Area>

        <div className={cn('ydl-color-picker__slider-group', !supportsEyeDropper && 'ydl-color-picker__slider-group--no-eyedropper')}>
          {supportsEyeDropper && (
            <ArkColorPicker.EyeDropperTrigger className="ydl-color-picker__eyedropper">
              <Pipette size={16} strokeWidth={2} aria-hidden />
            </ArkColorPicker.EyeDropperTrigger>
          )}

          <div className="ydl-color-picker__channel-sliders">
            <ArkColorPicker.ChannelSlider channel="hue">
              <ArkColorPicker.ChannelSliderTrack />
              <ArkColorPicker.ChannelSliderThumb />
            </ArkColorPicker.ChannelSlider>

            <ArkColorPicker.ChannelSlider channel="alpha">
              <ArkColorPicker.TransparencyGrid />
              <ArkColorPicker.ChannelSliderTrack />
              <ArkColorPicker.ChannelSliderThumb />
            </ArkColorPicker.ChannelSlider>
          </div>
        </div>

        <div className="ydl-color-picker__channels">
          <ArkColorPicker.ChannelInput channel="hex" />
          <ArkColorPicker.ChannelInput channel="alpha" />
        </div>
      </ArkColorPicker.Content>
    </ArkColorPicker.Root>
  );
};
