import React, { useEffect } from 'react';
import { Editor, State } from '@ydesign/core';
// console.log('Editor ---> 123', Editor);

export const WorkspaceCanvas = () => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  // const canvasElRef = React.useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current as HTMLDivElement;
    const { clientHeight, clientWidth } = container;
    console.log('clientHeight ---> ', clientHeight);
    console.log('clientWidth ---> ', clientWidth);

    const editor = new Editor({
      id: 'layerhub_io_canvas',
      config: {
        size: {
          width: clientWidth,
          height: clientHeight,
        },
      },
      state: new State(),
    });
    console.log('控制画布的编辑器实例 ---> 1', editor);
  }, []);

  return (
    <div id="layerhub_io_canvas_container" ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          height: '100%',
          width: '100%',
        }}
      >
        <canvas id="layerhub_io_canvas"></canvas>
      </div>
    </div>
  );
};

export default WorkspaceCanvas;
