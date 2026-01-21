import React, { useEffect } from 'react';
import { Editor } from '@ydesign/core';
import type { StoreType } from '../model/store';
import { observer } from 'mobx-react-lite';

export type WorkspaceProps = {
  store: StoreType;
  components?: any;
};
export const WorkspaceCanvas = ({ store }: WorkspaceProps) => {
  console.log(store.width);
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current as HTMLDivElement;
    const { clientHeight, clientWidth } = container;

    const editor = new Editor({
      id: 'canvas',
      config: {
        // 画布大小
        size: {
          width: clientWidth,
          height: clientHeight,
        },
        // 工作区大小
        workareaConfig: {
          width: store.width,
          height: store.height,
          background: 'rgba(255,255,255,1)',
        },
      },
      // 画布容器
      container: container,
      state: {
        editor: store.editor,
        activeObject: store.selectedElements,
        // TODO: 临时数据
        objects: [],
        zoomRatio: store.scale,
        setEditor: store._setEditor,
        setActiveObject: store.selectElements,
        // TODO: 临时数据
        setObjects: (o: any) => {
          console.log('更新上下文 ---> ', o);
        },
        setZoomRatio: store.setScale,
      },
    });
    store._setEditor(editor);
    // 设置事件监听
    store.setupEditorListeners();

    //@ts-ignore
    window._c = editor;

    return () => {
      console.log('更新 canvas');
      editor.destroy();
    };
  }, []);

  return (
    <div
      id="canvas_container"
      ref={containerRef}
      style={{ flex: 1, position: 'relative', overflow: 'hidden' }}
      className="bg-[#ecf0f1] dark:bg-[#92969d]"
    >
      {/* 内部阴影 */}
      <div className="inside-shadow w-full h-full shadow-inner" style={{ position: 'absolute', zIndex: 2, pointerEvents: 'none' }}></div>
      <div
        style={{
          position: 'absolute',
          height: '100%',
          width: '100%',
        }}
      >
        <canvas id="canvas"></canvas>
      </div>
    </div>
  );
};

export default observer(WorkspaceCanvas);
