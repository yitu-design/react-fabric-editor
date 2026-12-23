import React, { useEffect, useState, useCallback, useLayoutEffect } from 'react';
import { Editor } from '@ydesign/core/legacy';
import type { StoreType } from '../model/store';
import { observer } from 'mobx-react-lite';
import { canvasView } from '@/canvas-view';

/**
 * 判断背景色是否包含透明度（alpha < 1）
 */
function isBackgroundTransparent(bg: string | Record<string, any>): boolean {
  if (!bg) return false;
  if (typeof bg !== 'string') return false;
  if (bg === 'transparent') return true;
  const rgbaMatch = bg.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)/);
  if (rgbaMatch) {
    return parseFloat(rgbaMatch[1]) < 1;
  }
  return false;
}

interface WorkareaRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type WorkspaceProps = {
  store: StoreType;
  components?: any;
};
export const WorkspaceCanvas = observer(({ store }: WorkspaceProps) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [workareaRect, setWorkareaRect] = useState<WorkareaRect | null>(null);
  const showCheckerboard = isBackgroundTransparent(store.backgroundColor);

  // 计算 workarea 在屏幕上的位置
  const updateWorkareaRect = useCallback(() => {
    const editor = store.editor;
    if (!editor) return;
    const canvas = editor.customCanvas.canvas;
    const workarea = editor.workareaHandler.getWorkarea();
    if (!workarea) return;

    const vpt = canvas.viewportTransform;
    const zoom = vpt[0]; // scaleX = scaleY
    const panX = vpt[4];
    const panY = vpt[5];

    // workarea 在画布坐标系中的位置转换为屏幕像素
    const left = workarea.left * zoom + panX;
    const top = workarea.top * zoom + panY;
    const width = workarea.width * (workarea.scaleX || 1) * zoom;
    const height = workarea.height * (workarea.scaleY || 1) * zoom;

    setWorkareaRect({ left, top, width, height });
  }, [store.editor]);

  useLayoutEffect(() => {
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
          width: store.width,
          height: store.height,
          background: 'rgba(255,255,255,1)',
        },
      },
      container: container,
      state: {
        editor: store.editor,
        activeObject: store.selectedElements,
        objects: store.objects,
        zoomRatio: store.scale,
        setEditor: store._setEditor,
        setActiveObject: store.selectElements,
        setObjects: store.setObjects,
        setZoomRatio: store.setScale,
      },
    });
    store._setEditor(editor);
    store.setupEditorListeners();
    canvasView.attach(editor);

    //@ts-ignore
    window._c = editor;

    // 监听画布渲染完成，实时更新棋盘格位置
    const canvas = editor.customCanvas.canvas;
    canvas.on('after:render', updateWorkareaRect);

    return () => {
      canvasView.detach();
      canvas.off('after:render', updateWorkareaRect);
      editor.destroy();
    };
  }, []);

  // editor 就绪后首次计算
  useEffect(() => {
    updateWorkareaRect();
  }, [store.editor, updateWorkareaRect]);

  return (
    <div
      id="canvas_container"
      ref={containerRef}
      style={{ flex: 1, position: 'relative', overflow: 'hidden' }}
      className="bg-[#ecf0f1] dark:bg-[#1c1c1c]"
    >
      {/* 透明背景棋盘格 - 仅覆盖 workarea 区域，在 canvas 下层 */}
      {showCheckerboard && workareaRect && (
        <div
          style={{
            position: 'absolute',
            zIndex: 0,
            pointerEvents: 'none',
            left: workareaRect.left,
            top: workareaRect.top,
            width: workareaRect.width,
            height: workareaRect.height,
            backgroundImage:
              'linear-gradient(45deg, #e0e0e0 25%, transparent 25%), ' +
              'linear-gradient(-45deg, #e0e0e0 25%, transparent 25%), ' +
              'linear-gradient(45deg, transparent 75%, #e0e0e0 75%), ' +
              'linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)',
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
          }}
        />
      )}
      {/* 内部阴影 */}
      <div className="inside-shadow w-full h-full shadow-inner" style={{ position: 'absolute', zIndex: 3, pointerEvents: 'none' }}></div>
      <div
        style={{
          position: 'absolute',
          zIndex: 1,
          height: '100%',
          width: '100%',
        }}
      >
        <canvas id="canvas"></canvas>
      </div>
    </div>
  );
});

export default WorkspaceCanvas;
