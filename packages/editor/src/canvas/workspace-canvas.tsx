import React from 'react';

export const WorkspaceCanvas = () => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasElRef = React.useRef<HTMLCanvasElement>(null);

  return (
    <div ref={containerRef} className="flex-1 bg-zinc-900">
      <canvas ref={canvasElRef} />
    </div>
  );
};

export default WorkspaceCanvas;
