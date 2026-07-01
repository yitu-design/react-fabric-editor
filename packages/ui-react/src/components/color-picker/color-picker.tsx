/**
 * ColorPicker —— 兼容 antd ColorPicker 在 react-editor 中的常用 API。
 */
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Popover, type PopoverPlacement } from '../popover';
import { cn } from '../../utils/cn';
import { colorPickerNestZIndex, usePopoverNestLevel } from '../../utils/popover-nest';
import {
  Color,
  colorToPickerString,
  gradientFromColor,
  normalizeColor,
  type ColorFormat,
  type ColorGenInput,
  type GradientStopInput,
} from './color-value';
import { GradientPanel } from './gradient-panel';
import { SingleColorPanel } from './single-panel';
import './color-picker.css';

export type { Color, ColorFormat, ColorGenInput, GradientStopInput };
export type ColorMode = 'single' | 'gradient';
export type ColorValueType = ColorGenInput;

export interface ColorPickerProps {
  value?: ColorValueType;
  defaultValue?: ColorValueType;
  mode?: ColorMode | ColorMode[];
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  disabled?: boolean;
  className?: string;
  /** 颜色面板弹出位置，嵌套在 Popover 内时建议 top-start */
  placement?: PopoverPlacement;
  showText?: boolean;
  styles?: {
    root?: CSSProperties;
    body?: CSSProperties;
    content?: CSSProperties;
  };
  onOpenChange?: (open: boolean) => void;
  onChange?: (value: Color) => void;
  onChangeComplete?: (value: Color) => void;
}

const resolveModes = (mode?: ColorMode | ColorMode[]): ColorMode[] => {
  if (!mode) return ['single'];
  return Array.isArray(mode) ? mode : [mode];
};

const stopsFromColor = (color: Color): GradientStopInput[] => {
  if (color.isGradient()) {
    return color.getColors().map(({ color: c, percent }) => ({
      color: c.toRgbString(),
      percent,
    }));
  }
  return gradientFromColor(color);
};

const colorFromStops = (stops: GradientStopInput[]) => new Color(stops);

export const ColorPicker = ({
  value,
  defaultValue,
  mode,
  format,
  defaultFormat,
  disabled,
  className,
  placement = 'bottom-start',
  showText,
  styles,
  onOpenChange,
  onChange,
  onChangeComplete,
}: ColorPickerProps) => {
  const modes = resolveModes(mode);
  const hasGradient = modes.includes('gradient');
  const hasSingle = modes.includes('single');

  const [open, setOpen] = useState(false);
  const [innerMode, setInnerMode] = useState<ColorMode>(() => {
    const initial = normalizeColor(value ?? defaultValue);
    if (initial.isGradient() && hasGradient) return 'gradient';
    return hasSingle ? 'single' : 'gradient';
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const cachedGradientRef = useRef<GradientStopInput[] | null>(null);

  const mergedColor = useMemo(() => normalizeColor(value ?? defaultValue), [value, defaultValue]);
  const [draftStops, setDraftStops] = useState<GradientStopInput[]>(() => stopsFromColor(mergedColor));

  useEffect(() => {
    if (!open) {
      setDraftStops(stopsFromColor(mergedColor));
      if (mergedColor.isGradient() && hasGradient) {
        setInnerMode('gradient');
      } else if (hasSingle) {
        setInnerMode('single');
      }
    }
  }, [mergedColor, open, hasGradient, hasSingle]);

  const emitChange = (next: Color, complete?: boolean) => {
    onChange?.(next);
    if (complete) onChangeComplete?.(next);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled) return;
    setOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  const handleSingleChange = (css: string, complete?: boolean) => {
    const next = new Color(css);
    emitChange(next, complete);
  };

  const handleStopsChange = (stops: GradientStopInput[], complete?: boolean) => {
    const sorted = [...stops].sort((a, b) => a.percent - b.percent);
    setDraftStops(sorted);
    emitChange(colorFromStops(sorted), complete);
  };

  const handleActiveStopColorChange = (css: string, complete?: boolean) => {
    const nextStops = draftStops.map((stop, index) =>
      index === activeIndex ? { ...stop, color: css } : stop
    );
    handleStopsChange(nextStops, complete);
  };

  const switchMode = (nextMode: ColorMode) => {
    setInnerMode(nextMode);
    if (nextMode === 'single' && mergedColor.isGradient()) {
      setActiveIndex(0);
      cachedGradientRef.current = draftStops;
      const first = mergedColor.getColors()[0]!.color;
      emitChange(first, true);
      return;
    }
    if (nextMode === 'gradient' && !mergedColor.isGradient()) {
      const stops = cachedGradientRef.current ?? gradientFromColor(mergedColor);
      setDraftStops(stops);
      emitChange(colorFromStops(stops), true);
    }
  };

  const singleValue = innerMode === 'gradient' ? draftStops[activeIndex]?.color ?? '#000000' : colorToPickerString(mergedColor);
  const singleString = typeof singleValue === 'string' ? singleValue : new Color(singleValue).toRgbString();

  const triggerText = useMemo(() => {
    if (!showText) return '';
    if (format === 'rgb' || defaultFormat === 'rgb') return mergedColor.toRgbString();
    if (format === 'hsb') return mergedColor.toHsbString();
    return mergedColor.toHexString().toUpperCase();
  }, [mergedColor, showText, format, defaultFormat]);

  const isTransparentSwatch = mergedColor.isFullyTransparent();
  const nestLevel = usePopoverNestLevel();

  const trigger = (
    <button
      type="button"
      className={cn(
        'ydl-color-picker__trigger',
        open && 'ydl-color-picker__trigger--active',
        disabled && 'ydl-color-picker__trigger--disabled',
        className
      )}
      style={styles?.root}
      disabled={disabled}
      aria-label="颜色选择器"
    >
      <span
        className={cn('ydl-color-picker__swatch', isTransparentSwatch && 'ydl-color-picker__swatch--transparent')}
        style={{
          ...styles?.body,
          ...(isTransparentSwatch ? undefined : { background: mergedColor.toCssString() }),
        }}
      />
      {showText && <span className="ydl-color-picker__text">{triggerText}</span>}
    </button>
  );

  const panel = (
    <div className="ydl-color-picker__popup" style={styles?.content}>
      {hasGradient && hasSingle && (
        <div className="ydl-color-picker__mode-tabs">
          {hasSingle && (
            <button
              type="button"
              className={cn('ydl-color-picker__mode-tab', innerMode === 'single' && 'ydl-color-picker__mode-tab--active')}
              onClick={() => switchMode('single')}
            >
              纯色
            </button>
          )}
          {hasGradient && (
            <button
              type="button"
              className={cn('ydl-color-picker__mode-tab', innerMode === 'gradient' && 'ydl-color-picker__mode-tab--active')}
              onClick={() => switchMode('gradient')}
            >
              渐变
            </button>
          )}
        </div>
      )}

      {innerMode === 'gradient' && hasGradient && (
        <GradientPanel
          stops={draftStops}
          activeIndex={activeIndex}
          onActiveIndexChange={setActiveIndex}
          onStopsChange={handleStopsChange}
        />
      )}

      <SingleColorPanel
        value={singleString}
        format={format}
        defaultFormat={defaultFormat}
        onChange={css => {
          if (innerMode === 'gradient') {
            handleActiveStopColorChange(css);
          } else {
            handleSingleChange(css);
          }
        }}
        onChangeComplete={css => {
          if (innerMode === 'gradient') {
            handleActiveStopColorChange(css, true);
          } else {
            handleSingleChange(css, true);
          }
        }}
      />

    </div>
  );

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      content={panel}
      placement={placement}
      className="ydl-color-picker-popover"
      style={{ zIndex: colorPickerNestZIndex(nestLevel) }}
    >
      {trigger}
    </Popover>
  );
};
