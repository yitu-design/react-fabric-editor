import type { StoreType } from '@/model/store';
import type { FabricObject, Rect } from '@ydesign/core';
import type { ColorPickerProps, GetProp } from 'antd';

import { cssGradient2FabricGradient } from '@ydesign/core';
import { observer } from 'mobx-react-lite';
import { extendToolbar, ElementContainer } from './element-container';
import { convertFillToPickerValue } from '@/utils';
import { FiltersPicker } from '../toolbar/filters-picker';

import { useState, useRef, useMemo } from 'react';
import { ColorPicker, Popover, Button, InputNumber, Slider } from 'antd';
import { Logs, Ban } from 'lucide-react';
import { translate } from '@/utils/l10n';

type Color = GetProp<ColorPickerProps, 'value'>;
type Props = {
  store: StoreType;
  components?: any;
};
type ButtonProps = {
  element?: FabricObject;
  store: StoreType;
  elements: FabricObject[];
};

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
      allowClear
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
  return (
    <Popover
      trigger="click"
      content={
        <div style={{ width: 270 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 15 }}>
            <Button
              color={element?.strokeWidth === 0 ? 'primary' : 'default'}
              variant="filled"
              onClick={() => {
                store.editor?.objectsHandler.update({ strokeWidth: 0 });
                store._triggerUpdate();
              }}
            >
              <Ban size={16} />
            </Button>
            <Button
              color={element?.strokeWidth && element?.strokeDashArray?.length === 0 ? 'primary' : 'default'}
              variant="filled"
              onClick={() => {
                store.editor?.objectsHandler.update({
                  strokeDashArray: [],
                  strokeWidth: element?.strokeWidth || 10,
                  stroke: element?.stroke || '#000000',
                });
                store._triggerUpdate();
              }}
            >
              <svg width={16} height={16} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line x2={24} y1="50%" y2="50%" stroke="currentColor" strokeWidth="2" />
              </svg>
            </Button>
            <Button
              color={
                element?.strokeWidth && Array.isArray(element.strokeDashArray) && 4 === element.strokeDashArray[0]
                  ? 'primary'
                  : 'default'
              }
              variant="filled"
              onClick={() => {
                store.editor?.objectsHandler.update({
                  strokeDashArray: [4, 1],
                  strokeWidth: element?.strokeWidth || 10,
                  stroke: element?.stroke || '#000000',
                });
                store._triggerUpdate();
              }}
            >
              <svg width={16} height={16} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line x1="-1" x2="25" y1="50%" y2="50%" stroke="currentColor" strokeDasharray="12 2" strokeWidth="2" />
              </svg>
            </Button>
            <Button
              color={
                element?.strokeWidth && Array.isArray(element.strokeDashArray) && 2 === element.strokeDashArray[0]
                  ? 'primary'
                  : 'default'
              }
              variant="filled"
              onClick={() => {
                store.editor?.objectsHandler.update({
                  strokeDashArray: [2, 1],
                  strokeWidth: element?.strokeWidth || 10,
                  stroke: element?.stroke || '#000000',
                });
                store._triggerUpdate();
              }}
            >
              <svg width={16} height={16} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line x1="1" x2="23" y1="50%" y2="50%" stroke="currentColor" strokeDasharray="6 2" strokeWidth="2" />
              </svg>
            </Button>
            <Button
              color={
                element?.strokeWidth && Array.isArray(element.strokeDashArray) && 1 === element.strokeDashArray[0]
                  ? 'primary'
                  : 'default'
              }
              variant="filled"
              onClick={() => {
                store.editor?.objectsHandler.update({
                  strokeDashArray: [1, 1],
                  strokeWidth: element?.strokeWidth || 10,
                  stroke: element?.stroke || '#000000',
                });
                store._triggerUpdate();
              }}
            >
              <svg width={16} height={16} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line x1="1" x2="23" y1="50%" y2="50%" stroke="currentColor" strokeDasharray="2 2" strokeWidth="2" />
              </svg>
            </Button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 5 }}>
            <div>{translate('toolbar.strokeWidth')}</div>
            <div>
              <InputNumber
                value={element?.strokeWidth}
                style={{ width: 60 }}
                min={0}
                max={Math.round(Math.min(element?.width!, element?.height!) / 2)}
                onChange={e => {
                  store.editor?.objectsHandler.update({ strokeWidth: e! });
                  store._triggerUpdate();
                }}
              />
            </div>
          </div>
          <Slider
            value={element?.strokeWidth}
            onChange={e => {
              store.editor?.objectsHandler.update({ strokeWidth: e! });
              store._triggerUpdate();
            }}
            min={0}
            max={Math.round(Math.min(element?.width!, element?.height!) / 2)}
          />
          {element?.type === 'rect' && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 15,
                  paddingBottom: 5,
                }}
              >
                <div>{translate('toolbar.cornerRadius')}</div>
                <div>
                  <InputNumber
                    value={(element as Rect)?.rx}
                    style={{ width: 60 }}
                    min={0}
                    max={Math.round(Math.min(element?.width!, element?.height!) / 2)}
                    onChange={e => {
                      // rx 和 ry 保持一致才有效果的
                      store.editor?.objectsHandler.update({ rx: e!, ry: e! });
                      store._triggerUpdate();
                    }}
                  />
                </div>
              </div>
              <Slider
                value={(element as Rect)?.rx}
                onChange={e => {
                  store.editor?.objectsHandler.update({ rx: e!, ry: e! });
                  store._triggerUpdate();
                }}
                min={0}
                max={Math.round(Math.min(element?.width!, element?.height!) / 2)}
              />
            </>
          )}
        </div>
      }
    >
      <Button type="text" styles={{ root: { padding: '0 7px' } }} icon={<Logs size={16} style={{ display: 'flex' }} />}>
        {translate('toolbar.strokeSettings')}
      </Button>
    </Popover>
  );
});
export const FigureStroke = observer(({ store, elements }: ButtonProps) => {
  const figure = elements[0];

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

  // 没有描边宽度时不显示（hooks 之后再判断）
  if (!figure?.strokeWidth) return null;

  return (
    <ColorPicker
      value={pickerValue}
      allowClear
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
  const keys = ['FigureFill', 'FigureStroke', 'FigureSettings', 'FigureFilters'];
  const currentFigureToolbar = extendToolbar({ type: 'figure', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={currentFigureToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return (
          RenderComponent && (
            <RenderComponent elements={store.selectedElements} element={element} store={store} key={r} />
          )
        );
      }}
    />
  );
});
