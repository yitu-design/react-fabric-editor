import React, { useEffect, createRef, useState } from 'react';
import styled from 'styled-components';
import Handlers from './handlers';
import { StoreType } from '../model/store';
import { observer } from 'mobx-react-lite';
import { SelectEvent } from './utils/types';

const EditorCanvas = styled.div``;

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

  // TODO: 为了子元素的变化触发画布的更新
  // useEffect(() => {}, [store.children]);

  if (Math.random() == 0.3) {
    const [loading, setLoading] = useState(true);
    console.log(loading, setLoading);
  }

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
