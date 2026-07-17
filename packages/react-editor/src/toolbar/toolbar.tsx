import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { useRef } from 'react';
import TextToolbar from './text-toolbar';
import { HistoryButtons } from './history-buttons';
import { observer } from 'mobx-react-lite';

import DownloadButton from './download-button';
import { PositionPicker } from './position-picker';
import { OpacityPicker } from './opacity-picker';
import { LockButton } from './lock-button';
import { DuplicateButton } from './duplicate-button';
import { RemoveButton } from './remove-button';
import { GroupButton } from './group-button';
import { DefaultToolbar } from './default-toolbar';
import { ImageToolbar } from './image-toolbar';
import { ManyToolbar } from './many-toolbar';
import { FigureToolbar } from './figure-toolbar';

import { Button, Divider } from '@ydesign/ui-react';
import { tokens } from '@ydesign/ui-tokens';
import { Check, X } from 'lucide-react';

import { Button as ShadcnButton } from '@/components/ui/button';
import { Undo2 } from 'lucide-react';

import { mobileStyle } from '@/utils/screen';

const NavbarContainer = styled.div`
  white-space: nowrap;

  height: 50px;
  padding: 0 15px;
  position: relative;
  width: 100%;
  z-index: 10;
  ${mobileStyle('\n    max-width: 100vw;\n    overflow-x: auto;\n    overflow-y: hidden;\n  ')}
`;

const NavInner = styled.div`
  width: 100%;
  height: 100%;
  ${mobileStyle('\n    display: flex;\n  ')}
`;

export const NavBarGroup = styled.div`
  align-items: center;
  display: flex;
  height: 50px;
`;

// 裁剪确定的UI
const CropImageToolbar = ({ store }: { store: StoreType }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 50 }}>
      <Button
        variant="outline"
        tone="neutral"
        size="md"
        iconLeft={<Check size={16} />}
        onClick={() => {
          store.editor?.imageCropHandler.cropImg.onDeselectEvent();
        }}
      >
        完成
      </Button>
      <Button
        variant="outline"
        tone="neutral"
        size="md"
        iconLeft={<X size={16} />}
        onClick={() => {
          store.editor?.imageCropHandler.cropCancel();
        }}
      >
        取消
      </Button>
    </div>
  );
};

const ComponentsTypes: Record<string, React.FC<any>> = {
  textbox: TextToolbar,
  image: ImageToolbar,
  path: FigureToolbar,
  rect: FigureToolbar,
  circle: FigureToolbar,
  ellipse: FigureToolbar,
  triangle: FigureToolbar,
  cropimage: CropImageToolbar,
  many: ManyToolbar,
};

// 可以作为某些元素全部替换工具栏的场景
export function registerToolbarComponent(type: string, reactComponent: any) {
  ComponentsTypes[type] = reactComponent;
}

type ToolbarProps = {
  store: StoreType;
  downloadButtonEnabled?: boolean; // 默认是不显示的
  components?: any;
};
export const Toolbar = observer(({ store, downloadButtonEnabled, components = {} }: ToolbarProps) => {
  // 消除笔模式下隐藏整个顶部工具栏（只保留侧边 InpaintPanel 的操作）
  const isInpaintMode = store.openedSidePanel === 'inpaint';
  // if (store.openedSidePanel === 'inpaint') {
  //   return null;
  // }

  const oneType = 1 === new Set(store.selectedElements.map(e => e?.type)).size; // 去重后是否只有一个类型（这里的目的为了可以多个设置）
  const oneElement = 1 === store.selectedElements.length; // 是否只有一个元素
  const currentElement = store.selectedElements[0]; // 当前选中的元素
  const isLocked = store.selectedElements.length && store.selectedElements.every(e => e?.locked); // 是否有锁
  const isCrop = oneElement && currentElement?.isCropping; // 是否启动裁剪模式
  let CurrentToolbar = oneElement && ComponentsTypes[currentElement?.type];
  // 这里的目的为了可以多个同类型的元素设置
  oneType ? (CurrentToolbar = ComponentsTypes[currentElement?.type]) : store.selectedElements.length > 1 && (CurrentToolbar = ComponentsTypes.many);

  const customComponents = useRef(components);
  (Object.keys(components).some(e => components[e] !== customComponents.current[e]) ||
    Object.keys(customComponents.current).some(e => !(e in components))) &&
    (customComponents.current = Object.assign({}, components));

  const jsComponents = customComponents.current;
  const ActionControls = (null == jsComponents ? void 0 : jsComponents.ActionControls) || (downloadButtonEnabled ? DownloadButton : null);
  const Position = (null == jsComponents ? void 0 : jsComponents.Position) || PositionPicker;
  const Opacity = (null == jsComponents ? void 0 : jsComponents.Opacity) || OpacityPicker;
  const Lock = (null == jsComponents ? void 0 : jsComponents.Lock) || LockButton;
  const Duplicate = (null == jsComponents ? void 0 : jsComponents.Duplicate) || DuplicateButton;
  const Remove = (null == jsComponents ? void 0 : jsComponents.Remove) || RemoveButton;
  const History = (null == jsComponents ? void 0 : jsComponents.History) || HistoryButtons;
  const Group = (null == jsComponents ? void 0 : jsComponents.Group) || GroupButton;

  return (
    <NavbarContainer
      className="ydl-navbar design-toolbar"
      style={{ backgroundColor: tokens.color.bgContainer.css, color: tokens.color.text.css, borderBottom: `1px solid ${tokens.color.border.css}` }}
    >
      <NavInner>
        {/*  有主题色的按钮 */}
        <ShadcnButton variant="default" size="sm">
          主题色
        </ShadcnButton>
        <ShadcnButton variant="outline" size="sm">
          保存
        </ShadcnButton>
        <ShadcnButton variant="ghost" size="icon">
          <Undo2 />
        </ShadcnButton>

        {/* 左侧公共 */}
        {!isCrop && <History store={store} />}
        {/* 默认的工具栏 */}
        {!currentElement && !isInpaintMode && <DefaultToolbar store={store} components={jsComponents} />}
        {/* 当前选中的元素的工具栏 */}
        {CurrentToolbar && !isLocked && <CurrentToolbar store={store} components={jsComponents}></CurrentToolbar>}
        {/* 右侧公共 */}
        {!isCrop && (
          <NavBarGroup style={{ float: 'right' }}>
            <Group store={store} />
            <Position store={store} />
            {!isLocked && <Opacity store={store} />}
            <Lock store={store} />
            <Duplicate store={store} />
            <Remove store={store} />
            {ActionControls && (
              <>
                <Divider orientation="vertical" style={{ margin: '0 15px' }} />
                <ActionControls store={store} />
              </>
            )}
          </NavBarGroup>
        )}
      </NavInner>
    </NavbarContainer>
  );
});

export default Toolbar;
