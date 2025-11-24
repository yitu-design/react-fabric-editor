import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { Button } from '@/components/ui/button';
import { useRef } from 'react';
import TextToolbar from './text-toolbar';
import { HistoryButtons } from './history-buttons';
// import { Textbox } from 'fabric';

const NavbarContainer = styled.div`
  white-space: nowrap;

  height: 50px;
  padding: 0 15px;
  position: relative;
  width: 100%;
  z-index: 10;
`;

const NavInner = styled.div`
  width: 100%;
  height: 100%;
`;

export const NavBarGroup = styled.div`
  align-items: center;
  display: flex;
  height: 50px;
`;

const ComponentsTypes: Record<string, React.FC<any>> = {
  textbox: TextToolbar,
  many: () => <div>多选</div>,
};

export function registerToolbarComponent(type: string, reactComponent: any) {
  ComponentsTypes[type] = reactComponent;
}

type ToolbarProps = {
  store: StoreType;
  downloadButtonEnabled?: boolean;
  components?: any;
};
export const Toolbar = ({ store, downloadButtonEnabled, components = {} }: ToolbarProps) => {
  const oneType = 1 === new Set(store.selectedElements.map(e => e.type)).size; // 去重后是否只有一个类型
  const oneElement = 1 === store.selectedElements.length; // 是否只有一个元素
  const currentElement = store.selectedElements[0]; // 当前选中的元素

  let CurrentToolbar = oneElement && ComponentsTypes[currentElement.type];
  oneType
    ? (CurrentToolbar = ComponentsTypes[currentElement.type])
    : store.selectedElements.length > 1 && (CurrentToolbar = ComponentsTypes.many);

  const customComponents = useRef(components);
  (Object.keys(components).some(e => components[e] !== customComponents.current[e]) ||
    Object.keys(customComponents.current).some(e => !(e in components))) &&
    (customComponents.current = Object.assign({}, components));

  const jsComponents = customComponents.current;
  const History = (null == jsComponents ? void 0 : jsComponents.History) || HistoryButtons;

  // console.log('jsComponents ---> ', jsComponents);

  return (
    <NavbarContainer className="bp5-navbar design-toolbar">
      <NavInner>
        <NavBarGroup>
          <Button
            size="sm"
            onClick={() => {
              store.editor?.objectsHandlers.add();
            }}
          >
            添加文字
          </Button>
          <Button
            size="sm"
            onClick={() => {
              // console.log(store.editor?.customCanvas.canvas.getActiveObject());
              const activeObject: any | null = store.editor?.customCanvas.canvas.getActiveObject();
              if (activeObject) {
                // activeObject.set('fill', 'red');
                // store.editor?.customCanvas.canvas.renderAll();
                console.log(activeObject.toJSON());
                // activeObject.set('fill', 'red');
                const { selectionStart, selectionEnd } = activeObject;
                console.log(selectionStart, selectionEnd);
                if (selectionStart !== selectionEnd) {
                  console.log('有局部文字选中');
                  // 有局部文字选中
                  activeObject.setSelectionStyles({ fill: 'red' }, selectionStart, selectionEnd);
                } else {
                  // 没有局部文字选中，改整个文本颜色
                  activeObject.set({ fill: 'red' });
                }

                store.editor?.customCanvas.canvas.requestRenderAll();
              }
            }}
          >
            设置局部文字为红色
          </Button>
          <History />
        </NavBarGroup>
      </NavInner>
    </NavbarContainer>
  );
};

export default Toolbar;
