/**
 * 证件照的排版的专属 Section
 *  - 5寸相纸（127×89mm）
 *  - 6寸相纸（152×102mm）
 *  - 7寸相纸（178×127mm）
 *
 * 排版逻辑：
 *  1. 获取当前画布中的证件照对象（非 workarea、非排版单元格的对象）
 *  2. 将 workarea 尺寸改为对应相纸尺寸
 *  3. workarea 背景色改为白色
 *  4. 根据证件照尺寸计算行列数，均匀排列
 *  5. 每个单元格：先放一个带原始背景色的 Rect，再克隆一份证件照盖在上面，Rect 带灰色边框
 */
import React, { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { reaction } from 'mobx';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { Loader2 } from 'lucide-react';
import { Rect, FabricObject, Group, generateObjectId } from '@ydesign/core/legacy';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { unitToPx } from '@ydesign/react-editor/utils/unit';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { useProject } from '../project';

/** 相纸规格定义 */
const PAPER_SIZES = [
  { label: '5寸相纸', sub: '127×89mm', widthMm: 127, heightMm: 89 },
  { label: '6寸相纸', sub: '152×102mm', widthMm: 152, heightMm: 102 },
  { label: '7寸相纸', sub: '178×127mm', widthMm: 178, heightMm: 127 },
] as const;

/** 排版用的特殊 name 标识，方便清理 */
const IDPHOTO_CELL_NAME = 'idphoto_cell';

/** 单元格之间的间隔（px），对应灰色分割线的宽度 */
const CELL_GAP = 20;

/** mm 转 px */
function mmToPx(mm: number, dpi: number): number {
  return unitToPx({ unitVal: mm, dpi, unit: 'mm' });
}

/**
 * 缓存原始证件照数据，首次排版时存储，后续切换相纸尺寸复用
 */
interface CachedPhotoData {
  photo: FabricObject;
  photoWidth: number;
  photoHeight: number;
  originalFill: any;
}
let cachedData: CachedPhotoData | null = null;

/** 清除缓存 */
export function clearIdPhotoCache() {
  cachedData = null;
}

/**
 * 获取画布中的"原始证件照"对象列表
 */
function getSourcePhotos(canvas: any): FabricObject[] {
  return canvas.getObjects().filter((obj: any) => obj.id !== 'workarea' && obj.name !== IDPHOTO_CELL_NAME);
}

/**
 * 执行证件照排版
 */
async function layoutIdPhoto(store: StoreType, paper: (typeof PAPER_SIZES)[number]) {
  const editor = store.editor;
  if (!editor) {
    toast.error('编辑器未初始化');
    return;
  }

  const canvas = editor.customCanvas.canvas;
  const workarea = editor.workareaHandler.workarea;

  // 首次排版：从画布获取源数据并缓存
  if (!cachedData) {
    const photoObjects = getSourcePhotos(canvas);
    if (photoObjects.length === 0) {
      toast.warning('画布中没有证件照，请先添加一张证件照');
      return;
    }
    const photo = photoObjects[0];
    const photoWidth = (photo.width || 0) * (photo.scaleX || 1);
    const photoHeight = (photo.height || 0) * (photo.scaleY || 1);
    if (photoWidth <= 0 || photoHeight <= 0) {
      toast.warning('证件照尺寸异常');
      return;
    }
    cachedData = {
      photo,
      photoWidth,
      photoHeight,
      originalFill: workarea.fill,
    };
  }

  const { photo, photoWidth, photoHeight, originalFill } = cachedData;

  // 取消当前选中
  canvas.discardActiveObject();

  // 计算相纸像素尺寸
  const dpi = store.dpi || 72;
  const paperWidthPx = Math.round(mmToPx(paper.widthMm, dpi));
  const paperHeightPx = Math.round(mmToPx(paper.heightMm, dpi));

  // 清除画布上所有排版单元格和非 workarea 对象
  const allObjects = canvas.getObjects();
  allObjects.forEach((obj: any) => {
    if (obj.id !== 'workarea') {
      canvas.remove(obj);
    }
  });

  // 修改 workarea 尺寸和背景色为白色
  workarea.set({ width: paperWidthPx, height: paperHeightPx, fill: '#ffffff' });
  workarea.setCoords();

  // 计算排列：考虑间隔后能放几列 × 几行
  const cols = Math.floor((paperWidthPx + CELL_GAP) / (photoWidth + CELL_GAP));
  const rows = Math.floor((paperHeightPx + CELL_GAP) / (photoHeight + CELL_GAP));

  if (cols <= 0 || rows <= 0) {
    toast.warning('证件照尺寸超过相纸尺寸，无法排版');
    editor.workareaHandler.auto();
    editor.emit('workarea:changed', { target: workarea, action: 'workarea:resize' });
    return;
  }

  // 计算居中偏移量（含间隔的总宽高）
  const totalWidth = cols * photoWidth + (cols - 1) * CELL_GAP;
  const totalHeight = rows * photoHeight + (rows - 1) * CELL_GAP;
  const offsetX = (paperWidthPx - totalWidth) / 2;
  const offsetY = (paperHeightPx - totalHeight) / 2;

  // 为每个单元格创建 Group(Rect + Image)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cellLeft = offsetX + col * (photoWidth + CELL_GAP);
      const cellTop = offsetY + row * (photoHeight + CELL_GAP);

      // 背景矩形：使用原来 workarea 的 fill，带灰色边框线
      const bgRect = new Rect({
        originX: 'center',
        originY: 'center',
        width: photoWidth,
        height: photoHeight,
        fill: originalFill as string,
        stroke: '#cccccc',
        strokeWidth: 1,
      });

      // 克隆证件照
      const clonedPhoto = await photo.clone(['keyValues', 'src']);
      clonedPhoto.set({
        originX: 'center',
        originY: 'center',
        scaleX: photo.scaleX || 1,
        scaleY: photo.scaleY || 1,
      });

      // 创建 Group = Rect + Image
      const cellId = generateObjectId();
      const group = new Group([bgRect, clonedPhoto], {
        left: cellLeft,
        top: cellTop,
      });
      group.set('name', IDPHOTO_CELL_NAME);
      group.set('id', cellId);

      canvas.add(group);
    }
  }

  // 重新适配画布
  editor.workareaHandler.auto();
  editor.emit('workarea:changed', { target: workarea, action: 'workarea:resize' });

  // 更新 store 的背景色为白色
  store.setBackgroundColor('#ffffff', false);

  canvas.requestRenderAll();

  // 保存历史
  editor.historyHandler.save('update');
}

export const IdphotoPanel: React.FC<{ store: StoreType }> = observer(({ store }) => {
  const [activePaper, setActivePaper] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const project = useProject();

  // 打开面板时暂停自动存储，关闭（卸载）时恢复
  useEffect(() => {
    const prev = project.skipSaving;
    project.skipSaving = true;
    return () => {
      project.skipSaving = prev;
      clearIdPhotoCache();
    };
  }, [project]);

  // 默认渲染5寸相纸：等 project 加载完成后执行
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

  const handleLayout = async (index: number) => {
    setActivePaper(index);
    setLoading(true);
    try {
      await layoutIdPhoto(store, PAPER_SIZES[index]);
    } finally {
      setLoading(false);
    }
  };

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
