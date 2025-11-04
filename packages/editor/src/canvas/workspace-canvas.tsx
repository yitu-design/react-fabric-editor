import React, { useEffect } from 'react';
import { Editor, State } from '@ydesign/core';
// console.log('Editor ---> 123', Editor);

export const WorkspaceCanvas = () => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  // const canvasElRef = React.useRef<HTMLCanvasElement>(null);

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
      },
      state: new State(),
    });
    console.log('editor ---> ', editor);
  }, []);

  return (
    <div id="canvas_container" ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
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
