import React, { useEffect, createRef } from 'react';
import styled from 'styled-components';
import Handlers from './handlers';
import { StoreType } from '../model/store';
import { observer } from 'mobx-react-lite';
import { SelectEvent } from './utils/types';

const EditorCanvas = styled.div``;

type ToolbarProps = {
  type: string;
  usedItems: string[];
  components: Record<string, React.ComponentType | null>;
};

const extendToolbar = ({ type, usedItems, components }: ToolbarProps): string[] => {
  const newItems: string[] = [];

  // 遍历所有组件
  Object.entries(components).forEach(([componentName, component]) => {
    const lowerComponentName = componentName.toLowerCase();
    const lowerType = type.toLowerCase();

    // 检查组件名是否以type开头，但不完全等于type
    if (lowerComponentName.startsWith(lowerType) && lowerComponentName !== lowerType) {
      if (component) {
        // 如果组件存在且未被使用，则添加到新列表
        if (!usedItems.includes(componentName)) {
          newItems.push(componentName);
        }
      } else {
        console.error(`Polotno error: Toolbar has invalid React component "${componentName}"`);
      }
    }
  });

  // 过滤掉空值并合并已使用项和新项
  return [...usedItems.filter(Boolean), ...newItems];
};

// let onDomDrop = null;
// export const registerNextDomDrop = (e: any) => {
//   onDomDrop = e;
// };

export type WorkspaceProps = {
  store: StoreType;
  components?: any;
  backgroundColor?: string;
};
export const Workspace = observer(({ backgroundColor, store }: WorkspaceProps) => {
  const containerRef = createRef<HTMLDivElement>();
  const canvasEl = createRef<HTMLCanvasElement>();

  // 初始化画布
  useEffect(() => {
    const _handler = new Handlers({
      canvasElParent: containerRef.current!,
      canvasEl: canvasEl.current!,
      backgroundColor: backgroundColor,
      workareaWidth: store.width,
      workareaHeight: store.height,
    });
    store.setHandler(_handler);

    /**
     * 监听选择事件
     */
    _handler.event.on(SelectEvent.ONE, (e: { id: string }[]) => {
      store.selectElements(e.map((i) => i.id.toString()));
    });
    _handler.event.on(SelectEvent.MULTI, (e: { id: string }[]) => {
      store.selectElements(e.map((i: { id: string }) => i.id.toString()));
    });
    _handler.event.on(SelectEvent.CANCEL, (e: { id: string }[]) => {
      store.selectElements(e.map((i: { id: string }) => i.id.toString()));
    });
    /**
     * 监听数据有改变
     */
    _handler.event.on(SelectEvent.UPDATE, (e) => {
      // 更新object数据
      store.setRandomUpdate(e);
    });
    // 视窗的变化
    _handler.event.on(SelectEvent.ZOOM, (e) => {
      store.setScale(e);
    });

    //@ts-expect-error 测试使用
    window._c = _handler;
  }, []);

  return (
    <EditorCanvas
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        outline: 'none',
        flex: 1,
        backgroundColor: backgroundColor || '#f1f1f1',
      }}
      tabIndex={0}
      onDragOver={(e) => e.preventDefault()}
      // onDrop={(n) => {}}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden' }}>
        <canvas id="canvas" ref={canvasEl}></canvas>
      </div>
    </EditorCanvas>
  );
});
