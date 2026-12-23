import { FabricImage, Group, type FabricObject, type StaticCanvas } from 'fabric';
import type { ImageElement } from '../../models/schema';
import { paintImageStroke } from './image-mask';
import { EXPORT_TILE_MAX_SIDE, getExportBandHeight, type ExportDimensions } from '../../models/export';
import { PngWriter } from '../../models/png';

/**
 * Fabric 的对象缓存有尺寸上限，大倍率导出时会先画小图再放大而发糊。导出时全部直接绘制；
 * 需要先合成再叠加透明度或投影的对象（如半透明的组、带蒙版的图片），改用与输出画布同尺寸的图层。
 */
export function prepareForExport(obj: FabricObject): void {
  if (obj instanceof Group) obj.getObjects().forEach(prepareForExport);
  const isolated = (obj instanceof Group && (obj.opacity < 1 || Boolean(obj.shadow))) || obj.needsItsOwnCache();
  obj.objectCaching = false;
  if (isolated) renderOnLayer(obj);
}

function createLayer(width: number, height: number) {
  const el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  return { el, ctx: el.getContext('2d', { willReadFrequently: true })! };
}

/** 只保留图层中位于蒙版内的部分；直接按输出尺寸绘制，边缘不受缓存上限影响 */
function applyClipPath(ctx: CanvasRenderingContext2D, obj: FabricObject, clipPath: NonNullable<FabricObject['clipPath']>): void {
  ctx.save();
  if (!clipPath.absolutePositioned) obj.transform(ctx);
  clipPath.objectCaching = false;
  clipPath.globalCompositeOperation = clipPath.inverted ? 'destination-out' : 'destination-in';
  clipPath.render(ctx);
  ctx.restore();
}

function renderOnLayer(obj: FabricObject): void {
  const draw = obj.render.bind(obj);
  obj.render = (ctx: CanvasRenderingContext2D) => {
    if (obj.isNotVisible()) return;
    const { opacity, shadow, clipPath } = obj;
    ctx.save();
    ctx.globalAlpha *= opacity;
    obj._setShadow(ctx);
    // 图层比画布多出投影能到达的范围，分条时画布外的内容也能把投影投进来
    const pad = shadow ? Math.ceil(ctx.shadowBlur * 1.5 + Math.max(Math.abs(ctx.shadowOffsetX), Math.abs(ctx.shadowOffsetY))) : 0;
    const { el: layer, ctx: layerCtx } = createLayer(ctx.canvas.width + pad * 2, ctx.canvas.height + pad * 2);
    const { a, b, c, d, e, f } = ctx.getTransform();
    layerCtx.setTransform(a, b, c, d, e + pad, f + pad);
    try {
      obj.opacity = 1;
      obj.shadow = null;
      obj.clipPath = undefined;
      draw(layerCtx);
      if (clipPath) applyClipPath(layerCtx, obj, clipPath);
      const image = obj as FabricObject & { maskGeometry?: ImageElement['mask']; __ydesignImage?: ImageElement };
      if (obj instanceof FabricImage && (image.maskGeometry || image.__ydesignImage)) {
        layerCtx.save();
        obj.transform(layerCtx);
        if (image.__ydesignImage) paintImageStroke(layerCtx, obj, image.__ydesignImage);
        layerCtx.restore();
      }
    } finally {
      obj.opacity = opacity;
      obj.shadow = shadow;
      obj.clipPath = clipPath;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, -pad, -pad);
    ctx.restore();
    layer.width = layer.height = 0;
  };
}

/**
 * 绘制输出图片中的一块，坐标为输出像素。
 * 等同于 Fabric 的 `toCanvasElement`，但固定由 CPU 绘制：GPU 与 CPU 的抗锯齿和文字渲染略有差别，
 * 浏览器按画布大小自动选择时，同一张图的不同块会不一致。
 */
export function renderRegion(canvas: StaticCanvas, multiplier: number, left: number, top: number, width: number, height: number): HTMLCanvasElement {
  const { el, ctx } = createLayer(width, height);
  const { viewportTransform, width: originalWidth, height: originalHeight } = canvas;
  canvas.viewportTransform = [multiplier, 0, 0, multiplier, -left, -top];
  canvas.width = width;
  canvas.height = height;
  canvas.calcViewportBoundaries();
  try {
    canvas.renderCanvas(ctx, canvas.getObjects());
  } finally {
    canvas.viewportTransform = viewportTransform;
    canvas.width = originalWidth;
    canvas.height = originalHeight;
    canvas.calcViewportBoundaries();
  }
  return el;
}

/** 超出上限的画布不会报错，而是得到空白图片；先用一个像素检查 */
export function assertCanvasSize(width: number, height: number): void {
  const { el: probe, ctx } = createLayer(width, height);
  ctx.fillRect(width - 1, height - 1, 1, 1);
  let ok = false;
  try {
    ok = ctx.getImageData(width - 1, height - 1, 1, 1).data[3] === 255;
  } catch {
    // 无法分配内存
  }
  probe.width = probe.height = 0;
  if (!ok) throw new Error(`浏览器无法生成 ${width} × ${height} 的图片，请降低尺寸或改用 PNG`);
}

/** 图形在画布边缘被裁切时抗锯齿会有偏差，多画一圈再裁掉 */
const TILE_MARGIN = 32;

/** 投影（含组内）最远能到达的距离，单位为输出像素。浏览器在画布边缘计算模糊不准确，分条时需多画这一圈 */
function getShadowReach(objects: readonly FabricObject[], multiplier: number): number {
  return Math.ceil(
    objects.reduce((reach, obj) => {
      const nested = obj instanceof Group ? getShadowReach(obj.getObjects(), multiplier) : 0;
      const { shadow } = obj;
      if (!shadow) return Math.max(reach, nested);
      const scale = shadow.nonScaling ? { x: 1, y: 1 } : obj.getObjectScaling();
      const own = (shadow.blur * 1.5 + Math.max(Math.abs(shadow.offsetX), Math.abs(shadow.offsetY))) * Math.max(scale.x, scale.y) * multiplier;
      return Math.max(reach, nested + own);
    }, 0)
  );
}

interface TiledExportOptions {
  dpi?: number;
  signal?: AbortSignal;
  onProgress?: (ratio: number) => void;
}

/** 逐块绘制并写入同一张 PNG */
export async function exportTiledPng(canvas: StaticCanvas, dims: ExportDimensions, options: TiledExportOptions): Promise<Blob> {
  const { width, height, multiplier } = dims;
  const { signal, onProgress } = options;
  const bandHeight = getExportBandHeight(width);
  const pad = TILE_MARGIN + getShadowReach(canvas.getObjects(), multiplier);
  const writer = new PngWriter(width, height, options.dpi);
  try {
    for (let top = 0; top < height; top += bandHeight) {
      const rows = Math.min(bandHeight, height - top);
      const band = new Uint8ClampedArray(width * rows * 4);
      for (let left = 0; left < width; left += EXPORT_TILE_MAX_SIDE) {
        signal?.throwIfAborted();
        const columns = Math.min(EXPORT_TILE_MAX_SIDE, width - left);
        const tile = renderRegion(canvas, multiplier, left - pad, top - pad, columns + pad * 2, rows + pad * 2);
        const { data } = tile.getContext('2d')!.getImageData(pad, pad, columns, rows);
        tile.width = tile.height = 0;
        if (columns === width) band.set(data);
        else for (let y = 0; y < rows; y += 1) band.set(data.subarray(y * columns * 4, (y + 1) * columns * 4), (y * width + left) * 4);
      }
      await writer.writeRows(band);
      onProgress?.((top + rows) / height);
      // 让出主线程，页面可以更新进度和响应取消
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    signal?.throwIfAborted();
    return await writer.finish();
  } catch (error) {
    await writer.abort();
    throw error;
  }
}
