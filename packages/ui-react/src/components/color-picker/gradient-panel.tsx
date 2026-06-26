import { type PointerEvent as ReactPointerEvent, useCallback, useRef, useState } from 'react';
import { Color, type GradientStopInput } from './color-value';
import { cn } from '../../utils/cn';

export interface GradientPanelProps {
  stops: GradientStopInput[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onStopsChange: (stops: GradientStopInput[], complete?: boolean) => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const sortStops = (stops: GradientStopInput[]) => [...stops].sort((a, b) => a.percent - b.percent);

const toGradientCss = (stops: GradientStopInput[]) => {
  const sorted = sortStops(stops);
  const colorsStr = sorted
    .map(stop => {
      const c = new Color(stop.color);
      return `${c.toRgbString()} ${stop.percent}%`;
    })
    .join(', ');
  return `linear-gradient(90deg, ${colorsStr})`;
};

export const GradientPanel = ({ stops, activeIndex, onActiveIndexChange, onStopsChange }: GradientPanelProps) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  const updateStopPercent = useCallback(
    (index: number, percent: number, complete?: boolean) => {
      const next = stops.map((stop, i) => (i === index ? { ...stop, percent: clamp(percent, 0, 100) } : stop));
      onStopsChange(sortStops(next), complete);
    },
    [onStopsChange, stops]
  );

  const getPercentFromEvent = (event: ReactPointerEvent) => {
    const bar = barRef.current;
    if (!bar) return 0;
    const rect = bar.getBoundingClientRect();
    return clamp(Math.round(((event.clientX - rect.left) / rect.width) * 100), 0, 100);
  };

  const onBarPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.target !== barRef.current) return;
    const percent = getPercentFromEvent(event);
    const next = sortStops([...stops, { color: stops[activeIndex]?.color ?? '#000000', percent }]);
    onStopsChange(next);
    onActiveIndexChange(next.findIndex(stop => stop.percent === percent));
  };

  const onThumbPointerDown = (index: number) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onActiveIndexChange(index);
    setDraggingIndex(index);

    const onMove = (moveEvent: PointerEvent) => {
      updateStopPercent(index, getPercentFromEvent(moveEvent as unknown as ReactPointerEvent));
    };
    const onUp = (upEvent: PointerEvent) => {
      updateStopPercent(index, getPercentFromEvent(upEvent as unknown as ReactPointerEvent), true);
      setDraggingIndex(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const onRemoveStop = (index: number) => {
    if (stops.length <= 2) return;
    const next = stops.filter((_, i) => i !== index);
    onStopsChange(sortStops(next), true);
    onActiveIndexChange(Math.min(activeIndex, next.length - 1));
  };

  return (
    <div className="ydl-color-picker__gradient">
      <div
        ref={barRef}
        className="ydl-color-picker__gradient-bar"
        style={{ background: toGradientCss(stops) }}
        onPointerDown={onBarPointerDown}
      >
        {sortStops(stops).map((stop, index) => (
          <button
            key={`${index}-${stop.percent}`}
            type="button"
            className={cn(
              'ydl-color-picker__gradient-thumb',
              (index === activeIndex || draggingIndex === index) && 'ydl-color-picker__gradient-thumb--active'
            )}
            style={{ left: `${stop.percent}%` }}
            onPointerDown={onThumbPointerDown(index)}
          >
            <span style={{ background: new Color(stop.color).toRgbString() }} />
          </button>
        ))}
      </div>
      {stops.length > 2 && (
        <button type="button" className="ydl-color-picker__gradient-remove" onClick={() => onRemoveStop(activeIndex)}>
          删除色标
        </button>
      )}
    </div>
  );
};
