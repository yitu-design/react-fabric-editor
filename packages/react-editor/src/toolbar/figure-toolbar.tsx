import type { ComponentType } from 'react';
import {
  getSupportedStyles,
  resolveStrokeAlign,
  SHAPE_PARAM_RANGE,
  type DesignElement,
  type LineElement,
  type RectElement,
  type ShapeElement,
  type StylePatch,
} from '@ydesign/core/headless';
import { ArrowLeftRight, Ban, Logs, MoveHorizontal, Shapes, SlidersHorizontal } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShapeGrid } from '@/components/shape-library';
import { getShapeGeometry, PathShapeLibs } from '@/config';
import { Slider } from '@/components/ui/slider';
import { translate } from '@/utils/l10n';
import { useLeafSelection } from '../hooks';
import type { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import { FiltersPicker } from './filters-picker';
import type { ElementToolbarProps } from './registry';
import { PaintPicker, StyleNumberInput } from './selection-style';

type Figure = RectElement | ShapeElement | LineElement;
type ButtonProps = {
  element?: DesignElement;
  store: StoreType;
  elements: DesignElement[];
};
type Props = ElementToolbarProps;

const isFigure = (element: DesignElement): element is Figure => element.type === 'rect' || element.type === 'shape' || element.type === 'line';
export const getFillKey = (fill: unknown): string => (typeof fill === 'string' ? fill : JSON.stringify(fill) ?? '');

export function FigureFill({ store, elements }: ButtonProps) {
  const setStyle = (patch: StylePatch) => store.editor.commands.setSelectionStyle(patch);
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
  min?: number;
  max: number;
  onChange: (value: number) => void;
};

function FigureSlider({ id, label, value, min = 0, max, onChange }: FigureSliderProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium" htmlFor={id}>
          {label}
        </label>
        <StyleNumberInput id={id} label={label} className="w-16 text-right tabular-nums" min={min} max={max} value={value} onChange={onChange} />
      </div>
      <Slider value={value} min={min} max={max} aria-label={label} onValueChange={next => onChange(typeof next === 'number' ? next : next[0])} />
    </div>
  );
}

type Options<T extends string> = ReadonlyArray<readonly [value: T, labelKey: string]>;

function FigureSelect<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Options<T>; onChange: (value: T) => void }) {
  const items = options.map(([value, key]) => ({ value, label: translate(`toolbar.${key}`) }));
  return (
    <div className="flex items-center justify-between gap-4 text-sm font-medium">
      {label}
      <Select items={items} value={value} onValueChange={next => next && onChange(next as T)}>
        <SelectTrigger size="sm" className="w-32 font-normal" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map(item => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const ALIGNS = [['inside', 'strokeAlignInside'], ['center', 'strokeAlignCenter'], ['outside', 'strokeAlignOutside']] as const;
const JOINS = [['miter', 'strokeJoinMiter'], ['round', 'strokeJoinRound'], ['bevel', 'strokeJoinBevel']] as const;
const CAPS = [['butt', 'strokeCapButt'], ['round', 'strokeCapRound'], ['square', 'strokeCapSquare']] as const;
const MARKERS = [['none', 'markerNone'], ['arrow', 'markerArrow'], ['triangle', 'markerTriangle'], ['circle', 'markerCircle']] as const;

export const FigureSettings = observer(function FigureSettings({ store, elements, element }: ButtonProps) {
  const setStyle = (patch: StylePatch) => store.editor.commands.setSelectionStyle(patch);
  const target = element && isFigure(element) ? element : elements.find(isFigure);
  if (!target) return null;
  const strokeWidth = target.strokeWidth ?? 0;
  const isLine = target.type === 'line';
  const supported = getSupportedStyles(target);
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
            {/* 直线没有描边就不可见，不提供「无描边」 */}
            {strokeOptions.filter(option => !isLine || option.value).map(({ value, label, preview }) => {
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
            min={isLine ? 1 : 0}
            max={isLine ? 60 : maxValue}
            onChange={strokeWidth => setStyle({ strokeWidth })}
          />
          {strokeWidth > 0 && target.type !== 'line' && (
            <FigureSelect label={translate('toolbar.strokeAlign')} value={resolveStrokeAlign(target)} options={ALIGNS} onChange={strokeAlign => setStyle({ strokeAlign })} />
          )}
          {strokeWidth > 0 && target.type !== 'line' && (
            <FigureSelect label={translate('toolbar.strokeJoin')} value={target.strokeJoin ?? 'miter'} options={JOINS} onChange={strokeJoin => setStyle({ strokeJoin })} />
          )}
          {strokeWidth > 0 && supported.includes('strokeCap') && (isLine || target.strokeDash) && (
            <FigureSelect label={translate('toolbar.strokeCap')} value={target.strokeCap ?? 'butt'} options={CAPS} onChange={strokeCap => setStyle({ strokeCap })} />
          )}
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
});

export function FigureStroke({ store, elements }: ButtonProps) {
  const setStyle = (patch: StylePatch) => store.editor.commands.setSelectionStyle(patch);
  const target = elements.find(isFigure);
  if (!target?.strokeWidth) return null;
  return <PaintPicker key={target.id} value={target.stroke ?? '#000000'} solidOnly={target.type === 'line'} onChange={stroke => setStyle({ stroke })} />;
}

/** 直线两端的端点样式 */
export const FigureMarkers = observer(function FigureMarkers({ store, elements }: ButtonProps) {
  const { commands } = store.editor;
  const line = elements.find(element => element.type === 'line');
  if (!line) return null;
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" className="px-2" />}>
        <MoveHorizontal size={16} />
        {translate('toolbar.lineEnds')}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-64">
        <div className="space-y-3">
          <FigureSelect label={translate('toolbar.lineStart')} value={line.startMarker ?? 'none'} options={MARKERS} onChange={startMarker => commands.setSelectionStyle({ startMarker })} />
          <FigureSelect label={translate('toolbar.lineEnd')} value={line.endMarker ?? 'none'} options={MARKERS} onChange={endMarker => commands.setSelectionStyle({ endMarker })} />
          <Button variant="outline" size="sm" className="w-full" onClick={() => commands.swapLineMarkers()}>
            <ArrowLeftRight size={16} />
            {translate('toolbar.swapLineEnds')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
});

const replaceShapes = PathShapeLibs.flatMap(group => group.children);

/** 替换形状，保留位置、尺寸和样式 */
export const FigureReplace = observer(function FigureReplace({ store }: ButtonProps) {
  const label = translate('toolbar.replaceShape');
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" className="px-2" />}>
        <Shapes size={16} />
        {label}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-[316px] p-2">
        <ShapeGrid
          className="max-h-[313px] overflow-y-auto"
          shapes={replaceShapes}
          getLabel={index => `${label} ${index + 1}`}
          onPick={shape => store.editor.commands.replaceShape(getShapeGeometry(shape))}
        />
      </PopoverContent>
    </Popover>
  );
});

/** 边数、角数和内径，只在图形具有这些参数时显示 */
export const FigureParams = observer(function FigureParams({ store, elements }: ButtonProps) {
  const { commands } = store.editor;
  const geometry = elements.flatMap(element => (element.type === 'shape' ? [element.geometry] : [])).find(({ kind }) => kind === 'polygon' || kind === 'star');
  if (!geometry) return null;
  const { sides, points, innerRatio } = SHAPE_PARAM_RANGE;
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" className="px-2" />}>
        <SlidersHorizontal size={16} />
        {translate('toolbar.shapeParams')}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-[294px]">
        <div className="space-y-4">
          {geometry.kind === 'polygon' && (
            <FigureSlider id="shape-sides" label={translate('toolbar.shapeSides')} {...sides} value={geometry.sides} onChange={value => commands.updateShapeGeometry({ sides: value })} />
          )}
          {geometry.kind === 'star' && (
            <>
              <FigureSlider id="shape-points" label={translate('toolbar.shapePoints')} {...points} value={geometry.points} onChange={value => commands.updateShapeGeometry({ points: value })} />
              <FigureSlider
                id="shape-inner-ratio"
                label={translate('toolbar.shapeInnerRatio')}
                min={innerRatio.min * 100}
                max={innerRatio.max * 100}
                value={Math.round(geometry.innerRatio * 100)}
                onChange={value => commands.updateShapeGeometry({ innerRatio: value / 100 })}
              />
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
});

const PROPS_MAP: Record<string, ComponentType<ButtonProps>> = {
  FigureFill,
  FigureStroke,
  FigureSettings,
  FigureMarkers,
  FigureReplace,
  FigureParams,
  FigureFilters: FiltersPicker,
};

// 名单只取决于元素类型，改样式时不变，否则会重新折叠并关闭「更多」里的弹层。
// 会随样式出现或消失的工具（描边颜色、图形参数）放在后面，避免把正在使用的工具挤走
const TOOLS: Record<Figure['type'], string[]> = {
  rect: ['FigureFill', 'FigureSettings', 'FigureFilters', 'FigureStroke'],
  shape: ['FigureFill', 'FigureSettings', 'FigureReplace', 'FigureParams', 'FigureFilters', 'FigureStroke'],
  line: ['FigureStroke', 'FigureSettings', 'FigureMarkers', 'FigureFilters'],
};

export const FigureToolbar = observer(function FigureToolbar({ store, components = {} }: Props) {
  const elements = useLeafSelection(store).filter(isFigure);
  if (!elements.length) return null;
  const tools = TOOLS[elements[0].type];
  const items = extendToolbar({ type: 'figure', usedItems: tools, components }).filter(name => tools.includes(name) || !(name in PROPS_MAP));
  return (
    <ElementContainer
      items={items}
      itemRender={(name: string) => {
        const RenderComponent = components[name] || PROPS_MAP[name];
        return RenderComponent && <RenderComponent elements={elements} element={elements[0]} store={store} key={name} />;
      }}
    />
  );
});
