import { useCallback, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { cn } from '@/lib/utils';

type DiscreteSliderProps = {
  value: number;
  values: readonly number[];
  onValueChange: (value: number) => void;
  formatLabel?: (value: number) => string;
  className?: string;
};

/** 固定轨道边距，保证同面板内不同档位数滑块左右对齐 */
const TRACK_INSET_PX = 6;

function getNearestIndex(values: readonly number[], value: number) {
  const exactIndex = values.indexOf(value);
  if (exactIndex >= 0) return exactIndex;

  return values.reduce((bestIndex, current, index) => {
    return Math.abs(current - value) < Math.abs(values[bestIndex] - value) ? index : bestIndex;
  }, 0);
}

function getMarkStyle(index: number, count: number): CSSProperties {
  if (count <= 1) {
    return { left: '50%', transform: 'translateX(-50%)' };
  }

  if (index === 0) {
    return { left: `${TRACK_INSET_PX}px`, transform: 'translateX(-50%)' };
  }

  if (index === count - 1) {
    return { right: `${TRACK_INSET_PX}px`, transform: 'translateX(50%)' };
  }

  const ratio = index / (count - 1);
  return {
    left: `calc(${TRACK_INSET_PX}px + ${ratio} * (100% - ${TRACK_INSET_PX * 2}px))`,
    transform: 'translateX(-50%)',
  };
}

function getLabelStyle(index: number, count: number): CSSProperties {
  if (count <= 1) {
    return { left: '50%', transform: 'translateX(-50%)' };
  }

  if (index === 0) {
    return { left: `${TRACK_INSET_PX}px` };
  }

  if (index === count - 1) {
    return { right: `${TRACK_INSET_PX}px`, textAlign: 'right' };
  }

  return getMarkStyle(index, count);
}

function DiscreteSlider({ value, values, onValueChange, formatLabel = String, className }: DiscreteSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const count = values.length;

  const selectedIndex = getNearestIndex(values, value);

  const selectFromPointer = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track || count === 0) return;

      if (count === 1) {
        onValueChange(values[0]);
        return;
      }

      const rect = track.getBoundingClientRect();
      const trackWidth = rect.width - TRACK_INSET_PX * 2;
      if (trackWidth <= 0) return;

      const ratio = Math.min(1, Math.max(0, (clientX - rect.left - TRACK_INSET_PX) / trackWidth));
      const nextIndex = Math.round(ratio * (count - 1));
      onValueChange(values[nextIndex] ?? values[0]);
    },
    [count, onValueChange, values],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      selectFromPointer(event.clientX);

      const handleMove = (moveEvent: globalThis.PointerEvent) => {
        selectFromPointer(moveEvent.clientX);
      };

      const handleUp = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [selectFromPointer],
  );

  if (count === 0) return null;

  const progressRatio = count <= 1 ? 0 : selectedIndex / (count - 1);

  return (
    <div className={cn('select-none', className)}>
      <div
        ref={trackRef}
        className="relative h-5 cursor-pointer touch-none"
        onPointerDown={handlePointerDown}
      >
        <div
          className="pointer-events-none absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-muted"
          style={{ left: TRACK_INSET_PX, right: TRACK_INSET_PX }}
        />
        <div
          className="pointer-events-none absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary"
          style={{
            left: TRACK_INSET_PX,
            width: count <= 1 ? 0 : `calc((100% - ${TRACK_INSET_PX * 2}px) * ${progressRatio})`,
          }}
        />

        {values.map((item, index) => (
          <div
            key={`tick-${item}`}
            className="pointer-events-none absolute top-1/2 -translate-y-1/2"
            style={getMarkStyle(index, count)}
          >
            {index === selectedIndex ? (
              <span className="block size-3 rounded-full border border-ring bg-background shadow-sm ring-2 ring-primary/20" />
            ) : (
              <span
                className={cn(
                  'block size-1.5 rounded-full',
                  index < selectedIndex ? 'bg-primary' : 'bg-muted-foreground/30',
                )}
              />
            )}
          </div>
        ))}
      </div>

      <div className="relative mt-2 h-4">
        {values.map((item, index) => (
          <button
            key={`label-${item}`}
            type="button"
            className={cn(
              'absolute top-0 max-w-[3.5rem] truncate text-xs leading-none transition-colors',
              index <= selectedIndex ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              index === selectedIndex && 'font-medium',
              index !== 0 && index !== count - 1 && 'text-center',
            )}
            style={getLabelStyle(index, count)}
            onClick={() => onValueChange(item)}
          >
            {formatLabel(item)}
          </button>
        ))}
      </div>
    </div>
  );
}

export { DiscreteSlider };
