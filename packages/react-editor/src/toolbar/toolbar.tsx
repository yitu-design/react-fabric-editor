import type { StoreType } from '../model/store';
import type { DesignElement } from '@ydesign/core';
import type React from 'react';
import styled, { type IStyledComponent } from 'styled-components';
import TextToolbar from './text-toolbar';
import { HistoryButtons } from './history-buttons';
import { observer } from 'mobx-react-lite';

import DownloadButton from './download-button';
import { PositionPicker } from './position-picker';
import { OpacityPicker } from './opacity-picker';
import { AnglePicker } from './angle-picker';
import { LockButton } from './lock-button';
import { DuplicateButton } from './duplicate-button';
import { RemoveButton } from './remove-button';
import { GroupButton } from './group-button';
import { DefaultToolbar } from './default-toolbar';
import { ImageToolbar } from './image-toolbar';
import { ManyToolbar } from './many-toolbar';
import { FigureToolbar } from './figure-toolbar';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Check, X } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';

import { mobileStyle } from '@/utils/screen';
import { useLeafSelection, useOverlay, useSelection } from '../hooks';
import {
  registerToolbarComponent,
  toolbarComponents,
  type ElementToolbarProps,
  type ToolbarComponents,
  type ToolbarControlProps,
  type ToolbarRegistry,
} from './registry';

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

export const NavBarGroup: IStyledComponent<'web', React.HTMLAttributes<HTMLDivElement>> = styled.div`
  align-items: center;
  display: flex;
  height: 50px;
`;

// 裁剪确定的UI
const CropImageToolbar = ({ store }: { store: StoreType }) => {
  const { commands } = store.editor;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 50 }}>
      <Button variant="outline" onClick={() => commands.finishImageCrop()}>
        <Check size={16} />
        完成
      </Button>
      <Button variant="outline" onClick={() => commands.cancelImageCrop()}>
        <X size={16} />
        取消
      </Button>
    </div>
  );
};

// 默认工具栏在模块初始化时注册；提前调用 registerToolbarComponent 注册的优先，不被默认值覆盖。
for (const [type, component] of Object.entries({
  text: TextToolbar,
  image: ImageToolbar,
  shape: FigureToolbar,
  line: FigureToolbar,
  rect: FigureToolbar,
  cropimage: CropImageToolbar,
  many: ManyToolbar,
} satisfies ToolbarRegistry)) {
  if (!toolbarComponents[type]) registerToolbarComponent(type, component);
}

export { registerToolbarComponent, type ElementToolbarProps, type ToolbarComponents, type ToolbarControlProps, type ToolbarRegistry };

function getToolbarType(element: DesignElement, registry: ToolbarRegistry) {
  if (element.type === 'unknown' && Object.hasOwn(registry, element.originalType)) return element.originalType;
  if (element.type !== 'shape') return element.type;
  // 支持按具体图形注册工具栏；未单独注册时共用 shape 工具栏。
  const { geometry } = element;
  if (geometry.kind === 'polygon' && geometry.sides === 3 && registry.triangle) return 'triangle';
  if (geometry.kind === 'ellipse' && element.width === element.height && registry.circle) return 'circle';
  return registry[geometry.kind] ? geometry.kind : 'shape';
}

export type ToolbarProps = {
  store: StoreType;
  downloadButtonEnabled?: boolean; // 默认是不显示的
  components?: ToolbarComponents;
  /** 按元素类型整栏替换工具栏，仅作用于当前编辑器实例。 */
  toolbars?: ToolbarRegistry;
};
export const Toolbar = observer(({ store, downloadButtonEnabled, components = {}, toolbars }: ToolbarProps) => {
  const isInpaintMode = store.openedSidePanel === 'inpaint';
  const { elements } = useSelection(store);
  const leaves = useLeafSelection(store);
  const isCrop = Boolean(useOverlay(store)?.croppingElementId);
  const isLocked = elements.length > 0 && elements.every(element => element.locked);
  const first = elements[0];
  const registry = toolbars ? { ...toolbarComponents, ...toolbars } : toolbarComponents;
  // 没有为组单独注册工具栏时，按组内元素的类型选择
  const types = new Set((registry.group ? elements : leaves).map(element => getToolbarType(element, registry)));
  const [type] = types;
  const CurrentToolbar = isCrop ? registry.cropimage : types.size > 1 ? registry.many : registry[type];

  const ActionControls = components.ActionControls || (downloadButtonEnabled ? DownloadButton : null);
  const Position = components.Position || PositionPicker;
  const Opacity = components.Opacity || OpacityPicker;
  const Angle = components.Angle || AnglePicker;
  const Lock = components.Lock || LockButton;
  const Duplicate = components.Duplicate || DuplicateButton;
  const Remove = components.Remove || RemoveButton;
  const History = components.History || HistoryButtons;
  const Group = components.Group || GroupButton;

  return (
    <>
      <NavbarContainer className="design-toolbar border-b border-border bg-background text-foreground">
        <NavInner>
          {/* 左侧公共 */}
          {!isCrop && <History store={store} />}
          {/* 默认的工具栏 */}
          {!first && !isCrop && !isInpaintMode && <DefaultToolbar store={store} components={components} />}
          {/* 当前选中的元素的工具栏 */}
          {CurrentToolbar && (isCrop || !isLocked) && <CurrentToolbar store={store} components={components} />}
          {/* 右侧公共 */}
          {!isCrop && (
            <NavBarGroup style={{ float: 'right' }}>
              <Group store={store} />
              {!isLocked && <Angle store={store} />}
              <Position store={store} />
              {!isLocked && <Opacity store={store} />}
              <Lock store={store} />
              <Duplicate store={store} />
              <Remove store={store} />
              {ActionControls && (
                <>
                  <Separator orientation="vertical" className="mx-[15px] self-center" />
                  <ActionControls store={store} />
                </>
              )}
            </NavBarGroup>
          )}
        </NavInner>
      </NavbarContainer>
      <Toaster position="top-center" />
    </>
  );
});

export default Toolbar;
