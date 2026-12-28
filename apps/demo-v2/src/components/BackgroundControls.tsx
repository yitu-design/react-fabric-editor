import React from 'react';
import { paintHasAlpha } from '@ydesign/core/headless';
import { useCommand, usePages } from '@ydesign/react-editor/hooks';
import { PaintEditor } from './PaintEditor';

/** 画布设置中的背景编辑 */
export function BackgroundControls() {
  const { pages, activePageId } = usePages();
  const page = pages.find(p => p.id === activePageId);
  const updatePage = useCommand('updatePage');
  if (!page) return null;

  return (
    <>
      <PaintEditor
        name="背景"
        value={page.background}
        onChange={(background, continuous) => updatePage({ background }, continuous ? `page-background:${page.id}` : undefined)}
      />
      {paintHasAlpha(page.background) && <div style={{ marginBottom: 8, opacity: 0.65 }}>画板将显示棋盘格底纹</div>}
    </>
  );
}
