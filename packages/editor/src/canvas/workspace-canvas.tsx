import React, { useEffect } from 'react';
import { Editor, State } from '@ydesign/core';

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
        workareaConfig: {
          width: 750,
          height: 1250,
          background: 'rgba(255,255,200,1)',
        },
      },
      state: new State(),
    });
    console.log('editor ---> 213', editor);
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
