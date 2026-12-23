import type { StoreType } from '@/model/store';
import type { FabricObject } from '@ydesign/core/legacy';

import { cssGradient2FabricGradient } from '@ydesign/core/legacy';
import { observer } from 'mobx-react-lite';
import { extendToolbar, ElementContainer } from './element-container';
import { convertFillToPickerValue } from '@/utils';
import { FiltersPicker } from '../toolbar/filters-picker';

import { useState, useRef, useMemo } from 'react';
import { ColorPicker, type ColorGenInput } from '@/components/ui/color-picker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Logs, Ban } from 'lucide-react';
import { translate } from '@/utils/l10n';
import { canvasView, useCanvasSelection } from '@/canvas-view';

type Color = ColorGenInput;
type Props = {
  store: StoreType;
  components?: any;
};
type ButtonProps = {
  element?: FabricObject;
  store: StoreType;
  elements: FabricObject[];
};

const getSliderValue = (value: number | readonly number[]) => (Array.isArray(value) ? value[0] : value);

// 获取 fill 的唯一 key，用于比较是否真正变化
export const getFillKey = (fill: any): string => {
  if (!fill) return '';
  if (typeof fill === 'string') return fill;
  if (fill.colorStops) return JSON.stringify(fill.colorStops);
  return JSON.stringify(fill);
};

export const FigureFill = observer(({ store, elements }: ButtonProps) => {
  const figure = elements[0];

  // 本地状态：存储 antd Color 对象或转换后的值
  const [localColor, setLocalColor] = useState<Color>(() => convertFillToPickerValue(figure.fill));
  // 追踪是否正在编辑
  const isEditingRef = useRef(false);
  // 追踪上一次的 fabric fill key
  const prevFillKeyRef = useRef<string>(getFillKey(figure.fill));

  // 当 figure.fill 变化且不在编辑中时，同步到本地状态
  const currentFillKey = getFillKey(figure.fill);
  if (currentFillKey !== prevFillKeyRef.current && !isEditingRef.current) {
    prevFillKeyRef.current = currentFillKey;
    // 将 fabric 的 fill 转换为 antd ColorPicker 认识的格式
    setLocalColor(convertFillToPickerValue(figure.fill));
  }

  // 缓存 value，避免每次渲染生成新对象
  const pickerValue = useMemo(() => localColor, [getFillKey(localColor)]);

  return (
    <ColorPicker
      value={pickerValue}
      mode={['single', 'gradient']}
      onOpenChange={open => {
        isEditingRef.current = open;
        if (!open) {
          // 关闭时同步 fabric 的最新状态
          prevFillKeyRef.current = getFillKey(figure.fill);
        }
      }}
      onChange={color => {
        // 实时更新本地状态，保持 ColorPicker 的 UI 状态
        setLocalColor(color);
      }}
      onChangeComplete={color => {
        // 获取 CSS 格式的颜色值
        const cssValue = color.toCssString();

        // 根据是否是渐变色，转换为 fabric 认识的格式并更新
        if (cssValue.includes('gradient')) {
          const gradient = cssGradient2FabricGradient(cssValue);
          store.editor?.objectsHandler.update({ fill: gradient });
        } else {
          store.editor?.objectsHandler.update({ fill: cssValue });
        }
      }}
    />
  );
});
export const FigureSettings = observer(({ store, element }: ButtonProps) => {
  const view = useCanvasSelection()[0];
  const strokeWidth = view?.strokeWidth ?? 0;
  const strokeDash = view?.strokeDash;
  const cornerRadius = view?.rx ?? 0;
  const strokeBtn = (active: boolean) =>
    ({
      variant: active ? ('secondary' as const) : ('ghost' as const),
      size: 'icon' as const,
      'aria-pressed': active,
    }) as const;

  const maxValue = Math.round(Math.min(view?.width ?? 0, view?.height ?? 0) / 2);
  const strokeOptions = [
    { value: null, label: 'No stroke', preview: null },
    { value: [], label: 'Solid stroke', preview: undefined },
    { value: [4, 1], label: 'Long dashed stroke', preview: '12 2' },
    { value: [2, 1], label: 'Dashed stroke', preview: '6 2' },
    { value: [1, 1], label: 'Dotted stroke', preview: '2 2' },
  ] as const;

  const isStrokeOptionActive = (value: (typeof strokeOptions)[number]['value']) => {
    if (value === null) return strokeWidth === 0;
    if (!strokeWidth) return false;
    if (value.length === 0) return strokeDash === '';
    return strokeDash?.split(',')[0] === String(value[0]);
  };

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" className="px-2" />}>
        <Logs size={16} />
        {translate('toolbar.strokeSettings')}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-[294px]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            {strokeOptions.map(option => (
              <Button
                key={option.label}
                {...strokeBtn(isStrokeOptionActive(option.value))}
                aria-label={option.label}
                onClick={() => {
                  if (option.value === null) {
                    store.editor?.objectsHandler.update({ strokeWidth: 0 });
                  } else {
                    store.editor?.objectsHandler.update({
                      strokeDashArray: [...option.value],
                      strokeWidth: element?.strokeWidth || 10,
                      stroke: element?.stroke || '#000000',
                    });
                  }
                  canvasView.refresh('figure-stroke');
                }}
              >
                {option.value === null ? (
                  <Ban size={16} />
                ) : (
                  <svg width={16} height={16} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <line
                      x1={option.value.length ? 1 : undefined}
                      x2={option.value.length ? 23 : 24}
                      y1="50%"
                      y2="50%"
                      stroke="currentColor"
                      strokeDasharray={option.preview}
                      strokeWidth="2"
                    />
                  </svg>
                )}
              </Button>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium" htmlFor="figure-stroke-width">
                {translate('toolbar.strokeWidth')}
              </label>
              <Input
                id="figure-stroke-width"
                type="number"
                className="w-16 text-right tabular-nums"
                value={strokeWidth}
                min={0}
                max={maxValue}
                onChange={event => {
                  const value = event.currentTarget.valueAsNumber;
                  if (Number.isNaN(value)) return;
                  store.editor?.objectsHandler.update({ strokeWidth: value });
                  canvasView.refresh('figure-stroke');
                }}
              />
            </div>
            <Slider
              value={strokeWidth}
              min={0}
              max={maxValue}
              aria-label={translate('toolbar.strokeWidth')}
              onValueChange={value => {
                store.editor?.objectsHandler.update({ strokeWidth: getSliderValue(value) });
                canvasView.refresh('figure-stroke');
              }}
            />
          </div>

          {view?.type === 'rect' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" htmlFor="figure-corner-radius">
                  {translate('toolbar.cornerRadius')}
                </label>
                <Input
                  id="figure-corner-radius"
                  type="number"
                  className="w-16 text-right tabular-nums"
                  value={cornerRadius}
                  min={0}
                  max={maxValue}
                  onChange={event => {
                    const value = event.currentTarget.valueAsNumber;
                    if (Number.isNaN(value)) return;
                    store.editor?.objectsHandler.update({ rx: value, ry: value });
                    canvasView.refresh('figure-stroke');
                  }}
                />
              </div>
              <Slider
                value={cornerRadius}
                min={0}
                max={maxValue}
                aria-label={translate('toolbar.cornerRadius')}
                onValueChange={value => {
                  const nextValue = getSliderValue(value);
                  store.editor?.objectsHandler.update({ rx: nextValue, ry: nextValue });
                  canvasView.refresh('figure-stroke');
                }}
              />
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
});
export const FigureStroke = observer(({ store, elements }: ButtonProps) => {
  const figure = elements[0];
  const strokeWidth = useCanvasSelection()[0]?.strokeWidth ?? 0;

  // 本地状态：存储 antd Color 对象或转换后的值
  const [localColor, setLocalColor] = useState<Color>(() => convertFillToPickerValue(figure?.stroke));
  // 追踪是否正在编辑
  const isEditingRef = useRef(false);
  // 追踪上一次的 fabric stroke key
  const prevStrokeKeyRef = useRef<string>(getFillKey(figure?.stroke));

  // 当 figure.stroke 变化且不在编辑中时，同步到本地状态
  const currentStrokeKey = getFillKey(figure?.stroke);
  if (currentStrokeKey !== prevStrokeKeyRef.current && !isEditingRef.current) {
    prevStrokeKeyRef.current = currentStrokeKey;
    setLocalColor(convertFillToPickerValue(figure?.stroke));
  }

  // 缓存 value，避免每次渲染生成新对象
  const pickerValue = useMemo(() => localColor, [getFillKey(localColor)]);

  // strokeWidth 为 0 时仍占位，避免 toolbar 项消失触发 OverflowList / MutationObserver 布局震荡
  if (!strokeWidth) {
    return <span style={{ display: 'inline-block', width: 32, height: 32, flexShrink: 0 }} aria-hidden />;
  }

  return (
    <ColorPicker
      value={pickerValue}
      mode={['single', 'gradient']}
      onOpenChange={open => {
        isEditingRef.current = open;
        if (!open) {
          prevStrokeKeyRef.current = getFillKey(figure.stroke);
        }
      }}
      onChange={color => {
        setLocalColor(color);
      }}
      onChangeComplete={color => {
        const cssValue = color.toCssString();

        if (cssValue.includes('gradient')) {
          const gradient = cssGradient2FabricGradient(cssValue);
          store.editor?.objectsHandler.update({ stroke: gradient });
        } else {
          store.editor?.objectsHandler.update({ stroke: cssValue });
        }
      }}
    />
  );
});

const PROPS_MAP: { [key: string]: any } = {
  FigureFill,
  FigureStroke,
  FigureSettings,
  FigureFilters: FiltersPicker,
};
export const FigureToolbar = observer(({ store, components }: Props) => {
  const element = store.selectedElements[0];
  const keys = ['FigureSettings', 'FigureFilters', 'FigureFill', 'FigureStroke'];
  const currentFigureToolbar = extendToolbar({ type: 'figure', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={currentFigureToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return RenderComponent && <RenderComponent elements={store.selectedElements} element={element} store={store} key={r} />;
      }}
    />
  );
});
