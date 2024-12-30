import React from 'react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';

const FigureFill = () => {
  return <div>颜色</div>;
};

const PROPS_MAP = {
  FigureFill: FigureFill,
};

type Props = {
  store: StoreType;
  components?: any;
};
export const FigureToolbar = observer(({ store, components }: Props) => {
  const selectedElements = store.selectedElements[0];
  const keys = ['FigureFill'];
  const r = extendToolbar({ type: 'figure', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={r}
      itemRender={(a) => {
        const RenderComponent = components[a] || PROPS_MAP[a];
        return (
          RenderComponent && (
            <RenderComponent
              elements={selectedElements}
              element={selectedElements[0]}
              store={store}
              key={a}
            ></RenderComponent>
          )
        );
      }}
    ></ElementContainer>
  );
});
