import { Popover, Button, Switch, Slider, InputNumber, ColorPicker } from 'antd';
import { observer } from 'mobx-react-lite';
import { Sparkles } from 'lucide-react';
import { StoreType } from '../model/store';
import { FabricObject, Textbox } from '@ydesign/core';
import { isVectorShape } from '../utils';
import { useState } from 'react';

// 图片
// 文字
// 形状
// 他们会共用这个组件
const p = (e: number, t: number, n: number) => Math.max(t, Math.min(n, e));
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
const ItemFilters = ({ label, enabled, visible = true, onEnabledChange, numberValue, min, max, onNumberValueChange }: FilterProps) => {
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
    const isText = currentElement?.type === 'textbox';
    const isImage = currentElement?.type === 'image';
    const isShape = isVectorShape(currentElement);
    // const isImageOrShape = isImage || isShape;

    // const [blurEnabled, setBlurEnabled] = useState(false);
    // const [blurValue, setBlurValue] = useState(10);
    const [stroke, setStroke] = useState(currentElement?.stroke);
    const [strokeWidth, setStrokeWidth] = useState(currentElement?.strokeWidth);
    // const strokeWidth = currentElement?.strokeWidth;
    // const stroke = currentElement?.stroke;

    console.log('是不是文字', isText);
    console.log('是不是图片', isImage);
    console.log('是不是形状', isShape);

    const set = (options: any) => {
      store.editor?.objectsHandler.setTextStyle(options);
    };

    return (
      <Popover
        trigger="click"
        content={
          <div style={{ width: '250px', maxHeight: 'calc(100vh - 150px)', overflow: 'auto' }}>
            {/* <ItemFilters
              label="Blur"
              enabled={blurEnabled}
              onEnabledChange={e => {
                setBlurEnabled(e);
              }}
              min={0}
              max={100}
              numberValue={blurValue}
              onNumberValueChange={e => {
                setBlurValue(e);
              }}
            ></ItemFilters> */}
            {/* 文字描边 */}
            {isText && (
              <>
                <div style={{ display: 'inline-flex', justifyContent: 'space-between', width: '100%', padding: '6px' }}>
                  <span>Text Stroke</span>
                  <Switch
                    checked={!!strokeWidth}
                    onChange={e => {
                      set({ strokeWidth: e ? 10 : 0, stroke: e ? 'red' : null });
                      setStrokeWidth(e ? 10 : 0);
                      setStroke(e ? 'red' : null);
                    }}
                  ></Switch>
                </div>
                {!!strokeWidth && (
                  <>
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
                      ></InputNumber>
                    </div>
                  </>
                )}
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
              padding: '0 6px',
            },
          }}
        >
          Effects
        </Button>
      </Popover>
    );
  }
);
