/**
 * 证件照排版的专属 Section
 *  - 5寸相纸（127×89mm）
 *  - 6寸相纸（152×102mm）
 *  - 7寸相纸（178×127mm）
 */
import React, { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { reaction } from 'mobx';
import { v4 as uuid } from 'uuid';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { Loader2 } from 'lucide-react';
import {
  createRectElement,
  type DesignElement,
  type GroupElement,
  type Paint,
} from '@ydesign/core';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { unitToPx } from '@ydesign/react-editor/utils/unit';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { useProject } from '../project';

const PAPER_SIZES = [
  { label: '5寸相纸', sub: '127×89mm', widthMm: 127, heightMm: 89 },
  { label: '6寸相纸', sub: '152×102mm', widthMm: 152, heightMm: 102 },
  { label: '7寸相纸', sub: '178×127mm', widthMm: 178, heightMm: 127 },
] as const;

const IDPHOTO_CELL_NAME = 'idphoto_cell';
const CELL_GAP = 20;

function mmToPx(mm: number, dpi: number): number {
  return unitToPx({ unitVal: mm, dpi, unit: 'mm' });
}

interface CachedPhotoData {
  photo: DesignElement;
  photoWidth: number;
  photoHeight: number;
  originalFill: Paint;
}

let cachedData: CachedPhotoData | null = null;

export function clearIdPhotoCache() {
  cachedData = null;
}

function layoutIdPhoto(store: StoreType, paper: (typeof PAPER_SIZES)[number]) {
  const page = store.activePage;
  if (!page) {
    toast.error('当前没有活动页面');
    return;
  }

  if (!cachedData) {
    const source = page.children.find(el => el.name !== IDPHOTO_CELL_NAME);
    if (!source) {
      toast.warning('画布中没有证件照，请先添加一张证件照');
      return;
    }
    const photoWidth = source.width * Math.abs(source.scaleX || 1);
    const photoHeight = source.height * Math.abs(source.scaleY || 1);
    if (photoWidth <= 0 || photoHeight <= 0) {
      toast.warning('证件照尺寸异常');
      return;
    }
    cachedData = {
      photo: structuredClone(source),
      photoWidth,
      photoHeight,
      originalFill: structuredClone(page.background),
    };
  }

  const { photo, photoWidth, photoHeight, originalFill } = cachedData;
  const dpi = store.dpi || 72;
  const paperWidthPx = Math.round(mmToPx(paper.widthMm, dpi));
  const paperHeightPx = Math.round(mmToPx(paper.heightMm, dpi));

  const cols = Math.floor((paperWidthPx + CELL_GAP) / (photoWidth + CELL_GAP));
  const rows = Math.floor((paperHeightPx + CELL_GAP) / (photoHeight + CELL_GAP));

  store.editor.select([]);

  store.editor.transaction(tx => {
    tx.updatePage(page.id, { width: paperWidthPx, height: paperHeightPx, background: '#ffffff' });
    for (const el of page.children) {
      tx.removeElement(el.id, page.id);
    }

    if (cols <= 0 || rows <= 0) return;

    const totalWidth = cols * photoWidth + (cols - 1) * CELL_GAP;
    const totalHeight = rows * photoHeight + (rows - 1) * CELL_GAP;
    const offsetX = (paperWidthPx - totalWidth) / 2;
    const offsetY = (paperHeightPx - totalHeight) / 2;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cellLeft = offsetX + col * (photoWidth + CELL_GAP);
        const cellTop = offsetY + row * (photoHeight + CELL_GAP);

        const bgRect = createRectElement({
          id: uuid(),
          x: 0,
          y: 0,
          width: photoWidth,
          height: photoHeight,
          fill: structuredClone(originalFill),
          stroke: '#cccccc',
          strokeWidth: 1,
        });

        const clonedPhoto: DesignElement = {
          ...structuredClone(photo),
          id: uuid(),
          x: 0,
          y: 0,
        };

        const group: GroupElement = {
          id: uuid(),
          type: 'group',
          name: IDPHOTO_CELL_NAME,
          x: cellLeft,
          y: cellTop,
          width: photoWidth,
          height: photoHeight,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
          visible: true,
          locked: false,
          children: [bgRect, clonedPhoto],
        };

        tx.addElement(group, page.id);
      }
    }
  });

  if (cols <= 0 || rows <= 0) {
    toast.warning('证件照尺寸超过相纸尺寸，无法排版');
  }

  store.editor.commands.zoomToFit?.();
}

export const IdphotoPanel: React.FC<{ store: StoreType }> = observer(({ store }) => {
  const [activePaper, setActivePaper] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const project = useProject();

  useEffect(() => {
    const prev = project.skipSaving;
    project.skipSaving = true;
    return () => {
      project.skipSaving = prev;
      clearIdPhotoCache();
    };
  }, [project]);

  const handleLayout = (index: number) => {
    setActivePaper(index);
    setLoading(true);
    try {
      layoutIdPhoto(store, PAPER_SIZES[index]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (project.status === 'save' || project.status === 'saved') {
      handleLayout(0);
      return;
    }
    const dispose = reaction(
      () => project.status,
      status => {
        if (status === 'save' || status === 'saved') {
          dispose();
          handleLayout(0);
        }
      }
    );
    return () => dispose();
  }, [project.status]);

  return (
    <div style={{ padding: '12px 8px' }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <h5 style={{ marginTop: 0, marginBottom: 16, fontSize: 16, fontWeight: 600 }}>{translate('sidePanel.idphotoTitle')}</h5>

      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 10 }}>
        {PAPER_SIZES.map((paper, index) => (
          <Button
            key={index}
            variant={activePaper === index ? 'default' : 'outline'}
            className="w-full"
            size="lg"
            disabled={loading}
            onClick={() => handleLayout(index)}
            style={{
              height: 70,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            {loading && activePaper === index && (
              <Loader2
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  animation: 'spin 1s linear infinite',
                }}
              />
            )}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontWeight: 600 }}>{paper.label}</span>
              <span style={{ fontSize: 12, opacity: 0.7 }}>({paper.sub})</span>
            </div>
          </Button>
        ))}
      </div>

      {activePaper !== null && (
        <div style={{ marginTop: 16, textAlign: 'right' }}>
          <span style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
            {translate('sidePanel.idphotoTip').replace('{size}', PAPER_SIZES[activePaper].label)}
          </span>
        </div>
      )}
    </div>
  );
});
