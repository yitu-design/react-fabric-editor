import React, { useEffect } from 'react';
import { Editor } from '@ydesign/core';
import type { StoreType } from '../model/store';

export type WorkspaceProps = {
  store: StoreType;
  components?: any;
};
export const WorkspaceCanvas = ({ store }: WorkspaceProps) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current as HTMLDivElement;
    const { clientHeight, clientWidth } = container;

    const editor = new Editor({
      id: 'canvas',
      config: {
        size: {
          width: clientWidth,
          height: clientHeight,
        },
        workareaConfig: {
          width: 751,
          height: 1250,
          background: 'rgba(255,255,255,1)',
        },
      },
      container: container,
      state: {
        editor: store.editor,
        activeObject: null,
        objects: [],
        zoomRatio: 1,
        setEditor: store.setEditor,
        setActiveObject: (o: any) => {
          console.log('setActiveObject ---> ', o);
        },
        setObjects: (o: any) => {
          console.log('setObjects ---> ', o);
        },
        setZoomRatio: (o: any) => {
          console.log('setZoomRatio ---> ', o);
        },
      },
      // state: new State(), // 需要控制的状态，这个是需要使用方自己设计的
    });
    store.setEditor(editor);
    console.log('editor ---> ', editor, store);
  }, []);

  return (
    <div id="canvas_container" ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#ecf0f1' }}>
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

export default WorkspaceCanvas;
