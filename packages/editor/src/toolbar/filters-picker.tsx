import { Popover, Button, Switch, Slider, InputNumber, ColorPicker } from 'antd';
import { observer } from 'mobx-react-lite';
import { Sparkles } from 'lucide-react';
import { StoreType } from '../model/store';
import { FabricObject, Textbox } from '@ydesign/core';
import { isVectorShape } from '../utils';
import { useEffect, useState } from 'react';
// import type { ColorPickerProps, GetProp } from 'antd';
// type Color = GetProp<ColorPickerProps, 'value'>;

// 图片
// 文字
// 形状
// 他们会共用这个组件
const p = (e: number, t: number, n: number) => Math.max(t, Math.min(n, e));
const style1 = { display: 'inline-flex', justifyContent: 'space-between', width: '100%', padding: 6 };
const style2 = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 6 };
type FilterProps = {
  label?: string;
  enabled?: boolean;
  visible?: boolean;
  onEnabledChange: (enabled: boolean) => void;
  numberValue?: number;
  onNumberValueChange: (value: number) => void;
  min: number;
  max: number;
};
const ImageFilters = ({
  label,
  enabled,
  visible = true,
  onEnabledChange,
  numberValue,
  min,
  max,
  onNumberValueChange,
}: FilterProps) => {
  return visible ? (
    <>
      <div style={{ display: 'inline-flex', justifyContent: 'space-between', width: '100%', padding: '6px' }}>
        <span>{label}</span>
        <Switch
          checked={enabled}
          onChange={e => {
            onEnabledChange(e);
          }}
        ></Switch>
      </div>
      {enabled ? (
        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', marginTop: 10 }}>
          <div style={{ flex: 1 }}>
            <Slider
              value={numberValue}
              onChange={e => {
                onNumberValueChange(e);
              }}
              min={min}
              max={max}
            ></Slider>
          </div>
          <InputNumber
            size="small"
            style={{ width: 60, marginLeft: 10 }}
            value={numberValue}
            onChange={e => {
              onNumberValueChange(p(e!, min, max));
            }}
          ></InputNumber>
        </div>
      ) : null}
    </>
  ) : null;
};

export const FiltersPicker = observer(
  ({ element, store, elements }: { elements?: Array<FabricObject>; element?: FabricObject; store: StoreType }) => {
    const b = elements || [element];
    const currentElement = b[0];
    console.log('currentElement id ===> ', currentElement?.id);
    const isText = currentElement?.type === 'textbox';
    const isImage = currentElement?.type === 'image';
    const isShape = isVectorShape(currentElement);
    const isImageOrShape = isImage || isShape;
    console.log('是不是文字', isText);
    console.log('是不是图片', isImage);
    console.log('是不是形状', isImageOrShape);
    // const [blurEnabled, setBlurEnabled] = useState(false);
    // const [blurValue, setBlurValue] = useState(10);

    const [stroke, setStroke] = useState(currentElement?.stroke);
    const [strokeWidth, setStrokeWidth] = useState(currentElement?.strokeWidth);
    const [shadowOptions, setShadowOptions] = useState({
      enabled: !!currentElement?.shadow, // 这是一个虚拟的属性，UI层使用，fabric不需要的属性
      offsetX: currentElement?.shadow?.offsetX || 15,
      offsetY: currentElement?.shadow?.offsetY || 15,
      blur: currentElement?.shadow?.blur || 25,
      color: currentElement?.shadow?.color || 'rgba(0,0,0,0.45)',
      affectStroke: false,
      nonScaling: false,
      type: 'shadow',
    });

    useEffect(() => {
      setStroke(currentElement?.stroke);
      setStrokeWidth(currentElement?.strokeWidth);
      setShadowOptions({
        enabled: !!currentElement?.shadow,
        offsetX: currentElement?.shadow?.offsetX || 15,
        offsetY: currentElement?.shadow?.offsetY || 15,
        blur: currentElement?.shadow?.blur || 25,
        color: currentElement?.shadow?.color || 'rgba(0,0,0,0.45)',
        affectStroke: false,
        nonScaling: false,
        type: 'shadow',
      });
    }, [currentElement]);

    const set = (options: any) => {
      store.editor?.objectsHandler.setTextStyle(options);
    };

    const shadowHandleChange = (key: string, value: any) => {
      setShadowOptions({ ...shadowOptions, [key]: value });
      if (store.editor) {
        store.editor.objectsHandler.setShadow({ ...shadowOptions, [key]: value });
      }
    };

    return (
      <Popover
        trigger="click"
        content={
          <div style={{ width: '280px', maxHeight: 'calc(100vh - 150px)', overflow: 'auto' }}>
            {/* <ImageFilters
              label="Blur"
              visible={isImage}
              enabled={blurEnabled}
              onEnabledChange={e => {
                setBlurEnabled(e);
                if (e) {
                  store.editor?.imageFiltersHandler.applyBlur(true, 0.5);
                }
              }}
              min={0}
              max={100}
              numberValue={blurValue}
              onNumberValueChange={e => {
                setBlurValue(e);
              }}
            /> */}
            {/* 文字描边 */}
            {isText && (
              <>
                <div style={style1}>
                  <span>Text Stroke</span>
                  <Switch
                    checked={!!strokeWidth}
                    onChange={e => {
                      set({ strokeWidth: e ? 10 : 0, stroke: e ? 'red' : null });
                      setStrokeWidth(e ? 10 : 0);
                      setStroke(e ? 'red' : null);
                    }}
                  />
                </div>
                {!!strokeWidth && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px' }}>
                    <ColorPicker
                      value={stroke as string}
                      onChange={color => {
                        const colors = color.toCssString();
                        set({ stroke: colors });
                        setStroke(colors);
                      }}
                    />
                    <InputNumber
                      value={strokeWidth}
                      onChange={e => {
                        set({ strokeWidth: p(e!, 1, 30) });
                        setStrokeWidth(p(e!, 1, 30));
                      }}
                      style={{ width: 60 }}
                      min={1}
                      max={Math.round((currentElement as Textbox).fontSize / 2)}
                    />
                  </div>
                )}
              </>
            )}
            {/* shadow 图片or文字or形状 */}
            <div style={style1}>
              <span>Shadow</span>
              <Switch
                checked={!!shadowOptions.enabled}
                onChange={e => {
                  shadowHandleChange('enabled', e);
                }}
              />
            </div>
            {shadowOptions.enabled && (
              <>
                <div style={style2}>
                  <div>Blur</div>
                  <div>
                    <InputNumber
                      value={shadowOptions.blur}
                      style={{ width: 60 }}
                      min={0}
                      max={50}
                      onChange={e => {
                        shadowHandleChange('blur', e);
                      }}
                    />
                  </div>
                </div>
                <Slider value={shadowOptions.blur} onChange={e => shadowHandleChange('blur', e)} min={0} max={50} />
                <div style={style2}>
                  <div>Offset X</div>
                  <div>
                    <InputNumber
                      value={shadowOptions.offsetX}
                      style={{ width: 60 }}
                      min={-50}
                      max={50}
                      onChange={e => {
                        shadowHandleChange('offsetX', p(e!, -50, 50));
                      }}
                    />
                  </div>
                </div>
                <Slider value={shadowOptions.offsetX} onChange={e => shadowHandleChange('offsetX', e)} min={-50} max={50} />
                <div style={style2}>
                  <div>Offset Y</div>
                  <div>
                    <InputNumber
                      value={shadowOptions.offsetY}
                      style={{ width: 60 }}
                      min={-50}
                      max={50}
                      onChange={e => {
                        shadowHandleChange('offsetY', p(e!, -50, 50));
                      }}
                    />
                  </div>
                </div>
                <Slider value={shadowOptions.offsetY} onChange={e => shadowHandleChange('offsetY', e)} min={-50} max={50} />
                <div style={style2}>
                  <div>Color</div>
                  <ColorPicker
                    defaultFormat="rgb"
                    value={shadowOptions.color}
                    onChange={e => {
                      shadowHandleChange('color', e.toRgbString());
                    }}
                  />
                </div>
              </>
            )}
          </div>
        }
      >
        <Button
          type="text"
          icon={<Sparkles size={16} style={{ display: 'flex' }} />}
          styles={{
            root: {
              padding: '0 10px',
            },
          }}
        >
          Effects
        </Button>
      </Popover>
    );
  }
);
