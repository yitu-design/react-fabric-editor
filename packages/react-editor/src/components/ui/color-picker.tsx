import { type CSSProperties, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pipette, Trash2 } from 'lucide-react';
import { RgbaStringColorPicker } from 'react-colorful';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  Color,
  colorToPickerString,
  gradientFromColor,
  normalizeColor,
  type ColorFormat,
  type ColorGenInput,
  type ColorValueType,
  type GradientStopInput,
} from './color-picker-value';

export { Color };
export type { ColorFormat, ColorGenInput, ColorValueType, GradientStopInput };

export type ColorMode = 'single' | 'gradient';
export type ColorPickerPlacement =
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

export interface ColorPickerProps {
  value?: ColorValueType;
  defaultValue?: ColorValueType;
  mode?: ColorMode | ColorMode[];
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  disabled?: boolean;
  className?: string;
  placement?: ColorPickerPlacement;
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

type DraftStop = {
  id: string;
  color: string;
  percent: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const sortStops = (stops: DraftStop[]) => [...stops].sort((a, b) => a.percent - b.percent);
let stopSequence = 0;
const createStopId = () => `gradient-stop-${stopSequence++}`;

const resolveModes = (mode?: ColorMode | ColorMode[]) => {
  if (!mode) return ['single'] as ColorMode[];
  return Array.isArray(mode) ? mode : [mode];
};

const toDraftStops = (color: Color): DraftStop[] => {
  const stops = color.isGradient()
    ? color.getColors().map(stop => ({ color: stop.color.toRgbString(), percent: stop.percent }))
    : gradientFromColor(color).map(stop => ({ color: new Color(stop.color).toRgbString(), percent: stop.percent }));
  return stops.map(stop => ({ ...stop, id: createStopId() }));
};

const toColor = (stops: DraftStop[]) =>
  new Color(
    sortStops(stops).map(({ color, percent }) => ({
      color,
      percent,
    }))
  );

const toGradientCss = (stops: DraftStop[]) =>
  `linear-gradient(90deg, ${sortStops(stops)
    .map(stop => `${new Color(stop.color).toRgbString()} ${stop.percent}%`)
    .join(', ')})`;

const placementProps = (placement: ColorPickerPlacement) => {
  const [side, alignment] = placement.split('-') as ['top' | 'bottom' | 'left' | 'right', 'start' | 'end' | undefined];
  return {
    side,
    align: alignment ?? ('center' as const),
  };
};

const SingleColorPanel = ({
  value,
  onChange,
  onChangeComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  onChangeComplete: (value: string) => void;
}) => {
  const color = useMemo(() => new Color(value), [value]);
  const [hexDraft, setHexDraft] = useState(color.toHexString().toUpperCase());
  const [editingHex, setEditingHex] = useState(false);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const eyeDropper =
    typeof window === 'undefined'
      ? undefined
      : (
          window as Window & {
            EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
          }
        ).EyeDropper;

  useEffect(() => {
    if (!editingHex) setHexDraft(color.toHexString().toUpperCase());
  }, [color, editingHex]);

  useEffect(
    () => () => {
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    },
    []
  );

  const scheduleChangeComplete = (nextColor: string) => {
    if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    completeTimerRef.current = setTimeout(() => {
      completeTimerRef.current = null;
      onChangeComplete(nextColor);
    }, 100);
  };

  const completePickerChange = (nextColor: string) => {
    if (completeTimerRef.current) {
      clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    onChangeComplete(nextColor);
  };

  const withAlpha = (hex: string, alpha: number) => {
    const rgb = new Color(hex).toRgb();
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  };

  const commitHex = () => {
    if (!/^#[0-9a-f]{6}$/i.test(hexDraft)) {
      setHexDraft(color.toHexString().toUpperCase());
      return;
    }
    completePickerChange(withAlpha(hexDraft, color.getAlpha()));
  };

  return (
    <div className="space-y-3">
      <RgbaStringColorPicker
        className="editor-color-picker"
        color={color.toRgbString()}
        onChange={nextColor => {
          onChange(nextColor);
          scheduleChangeComplete(nextColor);
        }}
        onChangeEnd={completePickerChange}
      />
      <div className="grid grid-cols-[auto_minmax(0,1fr)_96px] items-center gap-2">
        {eyeDropper && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="吸取颜色"
            onClick={async () => {
              try {
                const result = await new eyeDropper().open();
                const nextColor = withAlpha(result.sRGBHex, color.getAlpha());
                onChange(nextColor);
                completePickerChange(nextColor);
              } catch {
                // The browser rejects when the user cancels the eyedropper.
              }
            }}
          >
            <Pipette />
          </Button>
        )}
        <Input
          value={hexDraft}
          aria-label="十六进制颜色"
          className={cn('font-mono uppercase', !eyeDropper && 'col-span-2')}
          onFocus={() => setEditingHex(true)}
          onChange={event => {
            const nextValue = event.target.value.startsWith('#') ? event.target.value : `#${event.target.value}`;
            setHexDraft(nextValue);
            if (/^#[0-9a-f]{6}$/i.test(nextValue)) {
              const nextColor = withAlpha(nextValue, color.getAlpha());
              onChange(nextColor);
              scheduleChangeComplete(nextColor);
            }
          }}
          onBlur={() => {
            setEditingHex(false);
            commitHex();
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <div className="relative">
          <Input
            type="number"
            min={0}
            max={100}
            value={Math.round(color.getAlpha() * 100)}
            aria-label="透明度"
            className="pr-6 text-right tabular-nums"
            onChange={event => {
              const alpha = event.currentTarget.valueAsNumber;
              if (Number.isNaN(alpha)) return;
              const nextColor = withAlpha(color.toHexString(), clamp(alpha, 0, 100) / 100);
              onChange(nextColor);
              scheduleChangeComplete(nextColor);
            }}
            onBlur={event => {
              const alpha = event.currentTarget.valueAsNumber;
              if (Number.isNaN(alpha)) return;
              completePickerChange(withAlpha(color.toHexString(), clamp(alpha, 0, 100) / 100));
            }}
          />
          <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
        </div>
      </div>
    </div>
  );
};

const GradientPanel = ({
  stops,
  activeId,
  onActiveIdChange,
  onStopsChange,
}: {
  stops: DraftStop[];
  activeId: string;
  onActiveIdChange: (id: string) => void;
  onStopsChange: (stops: DraftStop[], complete?: boolean) => void;
}) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const percentFromClientX = useCallback((clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    return clamp(Math.round(((clientX - rect.left) / rect.width) * 100), 0, 100);
  }, []);

  const updatePercent = useCallback(
    (id: string, percent: number, complete?: boolean) => {
      onStopsChange(
        stops.map(stop => (stop.id === id ? { ...stop, percent } : stop)),
        complete
      );
    },
    [onStopsChange, stops]
  );

  const handleThumbPointerDown = (id: string) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onActiveIdChange(id);

    const handleMove = (moveEvent: PointerEvent) => {
      updatePercent(id, percentFromClientX(moveEvent.clientX));
    };
    const handleUp = (upEvent: PointerEvent) => {
      updatePercent(id, percentFromClientX(upEvent.clientX), true);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div className="space-y-3">
      <div
        ref={trackRef}
        className="relative h-5 cursor-crosshair rounded-full border border-border"
        style={{ background: toGradientCss(stops) }}
        onPointerDown={event => {
          if (event.target !== trackRef.current) return;
          const percent = percentFromClientX(event.clientX);
          const activeColor = stops.find(stop => stop.id === activeId)?.color ?? '#000000';
          const nextStop = {
            id: createStopId(),
            color: activeColor,
            percent,
          };
          onActiveIdChange(nextStop.id);
          onStopsChange([...stops, nextStop], true);
        }}
      >
        {sortStops(stops).map(stop => (
          <button
            key={stop.id}
            type="button"
            className={cn(
              'absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white ring-1 ring-foreground/30 outline-none',
              stop.id === activeId && 'ring-3 ring-ring/50'
            )}
            style={{ left: `${stop.percent}%`, background: stop.color }}
            aria-label={`渐变色标 ${stop.percent}%`}
            onPointerDown={handleThumbPointerDown(stop.id)}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={0}
          max={100}
          className="w-20 text-right tabular-nums"
          value={stops.find(stop => stop.id === activeId)?.percent ?? 0}
          aria-label="色标位置"
          onChange={event => {
            const percent = event.currentTarget.valueAsNumber;
            if (Number.isNaN(percent)) return;
            updatePercent(activeId, clamp(percent, 0, 100));
          }}
          onBlur={event => {
            const percent = event.currentTarget.valueAsNumber;
            if (Number.isNaN(percent)) return;
            updatePercent(activeId, clamp(percent, 0, 100), true);
          }}
        />
        <span className="text-xs text-muted-foreground">%</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="ml-auto"
          disabled={stops.length <= 2}
          onClick={() => {
            const nextStops = stops.filter(stop => stop.id !== activeId);
            onActiveIdChange(nextStops[0]?.id ?? '');
            onStopsChange(nextStops, true);
          }}
        >
          <Trash2 />
          删除色标
        </Button>
      </div>
    </div>
  );
};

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
  const hasSingle = modes.includes('single');
  const hasGradient = modes.includes('gradient');
  const mergedColor = useMemo(() => normalizeColor(value ?? defaultValue), [defaultValue, value]);
  const [open, setOpen] = useState(false);
  const [innerMode, setInnerMode] = useState<ColorMode>(() =>
    mergedColor.isGradient() && hasGradient ? 'gradient' : hasSingle ? 'single' : 'gradient'
  );
  const [draftStops, setDraftStops] = useState<DraftStop[]>(() => toDraftStops(mergedColor));
  const [activeId, setActiveId] = useState(() => draftStops[0]?.id ?? 'stop-0');
  const cachedGradientRef = useRef<DraftStop[] | null>(null);

  useEffect(() => {
    if (open) return;
    const nextStops = toDraftStops(mergedColor);
    setDraftStops(nextStops);
    setActiveId(nextStops[0]?.id ?? 'stop-0');
    setInnerMode(mergedColor.isGradient() && hasGradient ? 'gradient' : hasSingle ? 'single' : 'gradient');
  }, [hasGradient, hasSingle, mergedColor, open]);

  const emitChange = (next: Color, complete?: boolean) => {
    onChange?.(next);
    if (complete) onChangeComplete?.(next);
  };

  const handleStopsChange = (stops: DraftStop[], complete?: boolean) => {
    const sorted = sortStops(stops);
    setDraftStops(sorted);
    emitChange(toColor(sorted), complete);
  };

  const handleActiveColorChange = (css: string, complete?: boolean) => {
    if (innerMode === 'single') {
      emitChange(new Color(css), complete);
      return;
    }
    handleStopsChange(
      draftStops.map(stop => (stop.id === activeId ? { ...stop, color: css } : stop)),
      complete
    );
  };

  const switchMode = (nextMode: ColorMode) => {
    if (nextMode === innerMode) return;
    setInnerMode(nextMode);
    if (nextMode === 'single') {
      cachedGradientRef.current = draftStops;
      emitChange(new Color(draftStops[0]?.color ?? '#000000'), true);
      return;
    }
    const nextStops = cachedGradientRef.current ?? toDraftStops(new Color(colorToPickerString(mergedColor)));
    setDraftStops(nextStops);
    setActiveId(nextStops[0]?.id ?? 'stop-0');
    emitChange(toColor(nextStops), true);
  };

  const activeColor =
    innerMode === 'gradient' ? (draftStops.find(stop => stop.id === activeId)?.color ?? '#000000') : colorToPickerString(mergedColor);
  const triggerText =
    format === 'rgb' || defaultFormat === 'rgb'
      ? mergedColor.toRgbString()
      : format === 'hsb'
        ? mergedColor.toHsbString()
        : mergedColor.toHexString().toUpperCase();

  return (
    <Popover
      open={open}
      onOpenChange={nextOpen => {
        if (disabled) return;
        setOpen(nextOpen);
        onOpenChange?.(nextOpen);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size={showText ? 'default' : 'icon'}
            className={cn('gap-2 p-1', className)}
            style={styles?.root}
            disabled={disabled}
            aria-label="颜色选择器"
          />
        }
      >
        <span className="color-picker-checkerboard relative size-6 shrink-0 overflow-hidden rounded-md border border-border">
          <span className="absolute inset-0" style={{ ...styles?.body, background: mergedColor.toCssString() }} />
        </span>
        {showText && <span className="font-mono text-xs">{triggerText}</span>}
      </PopoverTrigger>
      <PopoverContent {...placementProps(placement)} className="w-80" style={styles?.content}>
        {hasSingle && hasGradient ? (
          <Tabs value={innerMode} onValueChange={value => switchMode(value as ColorMode)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="single">纯色</TabsTrigger>
              <TabsTrigger value="gradient">渐变</TabsTrigger>
            </TabsList>
            <TabsContent value="single">
              <SingleColorPanel
                value={activeColor}
                onChange={css => handleActiveColorChange(css)}
                onChangeComplete={css => handleActiveColorChange(css, true)}
              />
            </TabsContent>
            <TabsContent value="gradient" className="space-y-4">
              <GradientPanel stops={draftStops} activeId={activeId} onActiveIdChange={setActiveId} onStopsChange={handleStopsChange} />
              <SingleColorPanel
                value={activeColor}
                onChange={css => handleActiveColorChange(css)}
                onChangeComplete={css => handleActiveColorChange(css, true)}
              />
            </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-4">
            {innerMode === 'gradient' && (
              <GradientPanel stops={draftStops} activeId={activeId} onActiveIdChange={setActiveId} onStopsChange={handleStopsChange} />
            )}
            <SingleColorPanel
              value={activeColor}
              onChange={css => handleActiveColorChange(css)}
              onChangeComplete={css => handleActiveColorChange(css, true)}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
