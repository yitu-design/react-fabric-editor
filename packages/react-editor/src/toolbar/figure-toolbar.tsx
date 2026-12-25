import type { ComponentType } from 'react';
import type { DesignElement, LineElement, RectElement, ShapeElement, StylePatch } from '@ydesign/core/headless';
import { Logs, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { translate } from '@/utils/l10n';
import { useLeafSelection, useSelection } from '../hooks';
import type { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import { FiltersPicker } from './filters-picker';
import { PaintPicker, StyleNumberInput, updateSelectedGroups } from './selection-style';

type Figure = RectElement | ShapeElement | LineElement;
type FigureStyle = Pick<StylePatch, 'fill' | 'stroke' | 'strokeWidth' | 'strokeDash' | 'cornerRadius'>;
type ButtonProps = {
  element?: DesignElement;
  store: StoreType;
  elements: DesignElement[];
};
type Props = {
  store: StoreType;
  components?: Record<string, ComponentType<ButtonProps>>;
};

const isFigure = (element: DesignElement): element is Figure => element.type === 'rect' || element.type === 'shape' || element.type === 'line';
export const getFillKey = (fill: unknown): string => (typeof fill === 'string' ? fill : JSON.stringify(fill) ?? '');

// 与 setSelectionStyle 的图形规则一致：实线移除虚线设置，直线描边只接受纯色。
function styleGroupFigure(element: DesignElement, patch: FigureStyle): DesignElement {
  if (!isFigure(element)) return element;
  const next = { ...element };
  if (patch.fill !== undefined && next.type !== 'line') next.fill = patch.fill;
  if (patch.stroke !== undefined) {
    if (next.type === 'line') next.stroke = typeof patch.stroke === 'string' ? patch.stroke : (patch.stroke.stops[0]?.color ?? '#000000');
    else next.stroke = patch.stroke;
  }
  if (patch.strokeWidth !== undefined) {
    next.strokeWidth = patch.strokeWidth;
    if (next.strokeWidth && !next.stroke) next.stroke = '#000000';
  }
  if (patch.strokeDash !== undefined) {
    if (patch.strokeDash?.length) next.strokeDash = [...patch.strokeDash];
    else delete next.strokeDash;
  }
  if (patch.cornerRadius !== undefined && next.type === 'rect') next.rx = next.ry = patch.cornerRadius;
  return JSON.stringify(next) === JSON.stringify(element) ? element : next;
}

function useFigureStyle(store: StoreType) {
  const { elements } = useSelection(store);
  return (patch: FigureStyle) => {
    if (elements.some(isFigure)) store.editor.commands.setSelectionStyle(patch);
    updateSelectedGroups(store, elements, element => styleGroupFigure(element, patch));
  };
}

export function FigureFill({ store, elements }: ButtonProps) {
  const setStyle = useFigureStyle(store);
  const target = elements.find(element => element.type === 'rect' || element.type === 'shape');
  return target ? <PaintPicker key={target.id} value={target.fill} onChange={fill => setStyle({ fill })} /> : null;
}

const strokeOptions = [
  { value: null, label: 'No stroke', preview: null },
  { value: [], label: 'Solid stroke', preview: undefined },
  { value: [4, 1], label: 'Long dashed stroke', preview: '12 2' },
  { value: [2, 1], label: 'Dashed stroke', preview: '6 2' },
  { value: [1, 1], label: 'Dotted stroke', preview: '2 2' },
] as const;

type FigureSliderProps = {
  id: string;
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
};

function FigureSlider({ id, label, value, max, onChange }: FigureSliderProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium" htmlFor={id}>
          {label}
        </label>
        <StyleNumberInput id={id} label={label} className="w-16 text-right tabular-nums" min={0} max={max} value={value} onChange={onChange} />
      </div>
      <Slider value={value} min={0} max={max} aria-label={label} onValueChange={next => onChange(typeof next === 'number' ? next : next[0])} />
    </div>
  );
}

export function FigureSettings({ store, elements, element }: ButtonProps) {
  const setStyle = useFigureStyle(store);
  const target = element && isFigure(element) ? element : elements.find(isFigure);
  if (!target) return null;
  const strokeWidth = target.strokeWidth ?? 0;
  const maxValue = Math.round(Math.min(target.width * target.scaleX, target.height * target.scaleY) / 2);

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" className="px-2" />}>
        <Logs size={16} />
        {translate('toolbar.strokeSettings')}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-[294px]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            {strokeOptions.map(({ value, label, preview }) => {
              const active = value === null ? strokeWidth === 0 : strokeWidth > 0 && String(target.strokeDash ?? '') === String(value);
              return (
                <Button
                  key={label}
                  variant={active ? 'secondary' : 'ghost'}
                  size="icon"
                  aria-pressed={active}
                  aria-label={label}
                  onClick={() => setStyle(value === null ? { strokeWidth: 0 } : { strokeDash: value.length ? value : null, strokeWidth: strokeWidth || 10 })}
                >
                  {value === null ? (
                    <Ban size={16} />
                  ) : (
                    <svg width={16} height={16} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <line
                        x1={value.length ? 1 : undefined}
                        x2={value.length ? 23 : 24}
                        y1="50%"
                        y2="50%"
                        stroke="currentColor"
                        strokeDasharray={preview}
                        strokeWidth="2"
                      />
                    </svg>
                  )}
                </Button>
              );
            })}
          </div>
          <FigureSlider
            id="figure-stroke-width"
            label={translate('toolbar.strokeWidth')}
            value={strokeWidth}
            max={target.type === 'line' ? 60 : maxValue}
            onChange={strokeWidth => setStyle({ strokeWidth })}
          />
          {target.type === 'rect' && (
            <FigureSlider
              id="figure-corner-radius"
              label={translate('toolbar.cornerRadius')}
              value={target.rx ?? 0}
              max={maxValue}
              onChange={cornerRadius => setStyle({ cornerRadius })}
            />
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function FigureStroke({ store, elements }: ButtonProps) {
  const setStyle = useFigureStyle(store);
  const target = elements.find(isFigure);
  // 不显示描边时仍占位，避免 OverflowList 反复计算布局。
  if (!target?.strokeWidth) return <span style={{ display: 'inline-block', width: 32, height: 32, flexShrink: 0 }} aria-hidden />;
  return <PaintPicker key={target.id} value={target.stroke ?? '#000000'} solidOnly={target.type === 'line'} onChange={stroke => setStyle({ stroke })} />;
}

const PROPS_MAP: Record<string, ComponentType<ButtonProps>> = {
  FigureSettings,
  FigureFilters: FiltersPicker,
  FigureFill,
  FigureStroke,
};

export function FigureToolbar({ store, components = {} }: Props) {
  const elements = useLeafSelection(store).filter(isFigure);
  if (!elements.length) return null;
  const items = extendToolbar({ type: 'figure', usedItems: Object.keys(PROPS_MAP), components });
  return (
    <ElementContainer
      items={items}
      itemRender={(name: string) => {
        const RenderComponent = components[name] || PROPS_MAP[name];
        return RenderComponent && <RenderComponent elements={elements} element={elements[0]} store={store} key={name} />;
      }}
    />
  );
}
