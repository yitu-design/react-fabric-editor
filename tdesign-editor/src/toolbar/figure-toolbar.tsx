import React from 'react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import ColorPicker from './color-picker';
import { Popover, Button, Position, Slider } from '@blueprintjs/core';
import { AlignTextBoth } from '@icon-park/react';
import { Disable } from '@blueprintjs/icons';
import { getName } from '../utils/l10n';
import { NumberInput, FiltersPicker } from './filters-picker';

type Props = {
  store: StoreType;
  components?: any;
};

type ButtonProps = {
  element?: fabric.Object;
  store: StoreType;
  elements: fabric.Object[];
};

export const FigureFill = observer(({ elements, store }: ButtonProps) => {
  const element = elements[0];
  return (
    <ColorPicker
      value={element.fill as string}
      style={{ marginRight: 5 }}
      onChange={(color) => {
        elements.forEach((e) => {
          store.setElement(e, { fill: color });
        });
      }}
      store={store}
    ></ColorPicker>
  );
});

export const FigureSettings = observer(({ store, elements, element }: ButtonProps) => {
  const set = (r) => {
    store.setElement(element, r);
  };
  return (
    <Popover
      position={Position.BOTTOM}
      content={
        <div style={{ padding: '15px', paddingTop: '15px', width: '270px' }}>
          <div
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '15px' }}
          >
            <Button
              active={0 === element.strokeWidth}
              style={{ width: '44px', height: '34px' }}
              icon={<Disable size={20} />}
              onClick={() => {
                set({ strokeWidth: 0 });
              }}
            ></Button>
            <Button
              active={element.strokeWidth && 0 === element.strokeDashArray?.length}
              onClick={() => {
                set({ strokeDashArray: [], strokeWidth: element.strokeWidth || 10 });
              }}
            >
              <svg width={24} height={24} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line x2={24} y1="50%" y2="50%" stroke="currentColor" strokeWidth="2"></line>
              </svg>
            </Button>
            <Button
              onClick={() => {
                set({ strokeDashArray: [4, 1], strokeWidth: element.strokeWidth || 10 });
              }}
              active={element.strokeWidth && Array.isArray(element.strokeDashArray) && 4 === element.strokeDashArray[0]}
            >
              <svg width={24} height={24} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line
                  x1="-1"
                  x2="25"
                  y1="50%"
                  y2="50%"
                  stroke="currentColor"
                  strokeDasharray="12 2"
                  strokeWidth="2"
                ></line>
              </svg>
            </Button>
            <Button
              onClick={() => {
                set({ strokeDashArray: [2, 1], strokeWidth: element.strokeWidth || 10 });
              }}
              active={element.strokeWidth && Array.isArray(element.strokeDashArray) && 2 === element.strokeDashArray[0]}
            >
              <svg width={24} height={24} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line
                  x1="1"
                  x2="23"
                  y1="50%"
                  y2="50%"
                  stroke="currentColor"
                  strokeDasharray="6 2"
                  strokeWidth="2"
                ></line>
              </svg>
            </Button>
            <Button
              onClick={() => {
                set({ strokeDashArray: [1, 1], strokeWidth: element.strokeWidth || 10 });
              }}
              active={element.strokeWidth && Array.isArray(element.strokeDashArray) && 1 === element.strokeDashArray[0]}
            >
              <svg width={24} height={24} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <line
                  x1="1"
                  x2="23"
                  y1="50%"
                  y2="50%"
                  stroke="currentColor"
                  strokeDasharray="2 2"
                  strokeWidth="2"
                ></line>
              </svg>
            </Button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '5px' }}>
            <div>{getName('toolbar.strokeWidth')}</div>
            <div>
              <NumberInput
                value={element.strokeWidth}
                onValueChange={(e) => {
                  set({ strokeWidth: e });
                }}
                style={{ width: 50 }}
                min={0}
                max={Math.round(Math.min(element.width, element.height) / 2)}
                buttonPosition="none"
              ></NumberInput>
            </div>
          </div>
          <Slider
            value={element.strokeWidth}
            onChange={(e) => {
              set({ strokeWidth: e });
            }}
            min={0}
            max={Math.round(Math.min(element.width, element.height) / 2)}
            labelRenderer={false}
          ></Slider>
        </div>
      }
    >
      <Button variant="minimal" icon={<AlignTextBoth theme="outline" size="24" className="bp5-icon" />}></Button>
    </Popover>
  );
});

export const FigureStroke = observer(({ store, elements }: ButtonProps) => {
  return elements.find((e) => e.strokeWidth) ? (
    <ColorPicker
      value={elements[0].stroke}
      style={{ marginRight: 5 }}
      onChange={(color) => {
        elements.forEach((e) => {
          store.setElement(e, { stroke: color });
        });
      }}
      store={store}
    ></ColorPicker>
  ) : null;
});

const PROPS_MAP = {
  FigureFill: FigureFill,
  FigureStroke: FigureStroke,
  FigureSettings: FigureSettings,
  FigureFilters: FiltersPicker,
};

export const FigureToolbar = observer(({ store, components }: Props) => {
  const n = store.selectedElements;
  const keys = ['FigureFill', 'FigureStroke', 'FigureSettings', 'FigureFilters'];
  const r = extendToolbar({ type: 'figure', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={r}
      itemRender={(a) => {
        const RenderComponent = components[a] || PROPS_MAP[a];
        return RenderComponent && <RenderComponent elements={n} element={n[0]} store={store} key={a}></RenderComponent>;
      }}
    ></ElementContainer>
  );
});
