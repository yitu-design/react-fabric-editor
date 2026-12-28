import type { DrawTool } from '../models/draw';
import type { ExportInspection } from '../models/export';
import type { FontOption } from '../models/fonts';
import type { LineProps } from '../models/line';
import type {
  DesignElement,
  DesignPage,
  FontResource,
  ImageCrop,
  ImageElement,
  ImageFilter,
  Paint,
  RectElement,
  ShapeElement,
  ShapeGeometry,
  TextElement,
} from '../models/schema';
import type { ShapeGeometryPatch } from '../models/shapes';
import type { StylePatch } from '../models/style';
import type { TextStylePatch, TextToggle } from '../models/text';
import type { AlignMode, ArrangeMode, DistributeDirection, FlipDirection } from '../plugins/editing';
import type { ExportImageOptions, ExportSvgOptions } from '../renderer/types';
import type { GuideLine, RulerColors } from '../store/editor-store';

/**
 * 全部内置命令的签名，也是对外的稳定 API。`registerCommand` 按此校验实现。
 * 命令由插件提供，未安装对应插件时读取该命令会抛错；不确定是否安装时先用 `Reflect.has(editor.commands, name)` 判断。
 *
 * 自定义命令通过声明合并加入：
 * `declare module '@ydesign/core' { interface EditorCommands { myCommand(id: string): void } }`
 */
export interface EditorCommands {
  // --- 内核，始终可用 ---
  addRect(props: Partial<RectElement> & Pick<RectElement, 'id'>): void;
  updateElement(id: string, patch: Partial<DesignElement>): void;
  removeElement(id: string): void;
  select(ids: readonly string[]): void;
  rotateSelection(angle: number): void;
  moveSelection(dx: number, dy: number, mergeKey?: string): void;
  exportJSON(options?: { pretty?: boolean }): string;
  importJSON(input: unknown): { pageCount: number; elementCount: number };
  exportImage(options?: ExportImageOptions & { pageId?: string }): Promise<Blob>;
  exportSVG(options?: ExportSvgOptions & { pageId?: string }): Promise<string>;
  inspectExport(options?: ExportImageOptions & { pageId?: string; minImageDpi?: number }): ExportInspection;

  // --- history ---
  undo(): boolean;
  redo(): boolean;

  // --- editing ---
  selectAll(): void;
  addText(props: Partial<TextElement> & Pick<TextElement, 'id'>): void;
  addImage(props: Pick<ImageElement, 'id' | 'src'> & Partial<Pick<ImageElement, 'originalSrc' | 'x' | 'y' | 'width' | 'height'>>): void;
  lockSelection(): void;
  unlockSelection(): void;
  reorderElement(id: string, toIndex: number): void;
  /** 返回新组 id；选中不足两个元素时返回 null */
  groupSelection(groupId?: string): string | null;
  /** 返回解组后的元素 id */
  ungroupSelection(): string[];
  alignSelection(mode: AlignMode): void;
  distributeSelection(direction: DistributeDirection): void;
  arrangeSelection(mode: ArrangeMode): void;
  /** 返回副本 id */
  duplicateSelection(offset?: number): string[];
  deleteSelection(): void;
  setSelectionOpacity(value: number): void;
  flipSelection(direction: FlipDirection): void;
  setSelectionStyle(patch: StylePatch): void;
  addPage(page: DesignPage, index?: number): void;
  removePage(pageId: string): void;
  movePage(fromIndex: number, toIndex: number): void;
  setActivePage(pageId: string): void;
  /** 修改当前页。`unit` 和 `dpi` 属于整份设计稿 */
  updatePage(
    patch: { width?: number; height?: number; background?: Paint; name?: string; unit?: string; dpi?: number },
    mergeKey?: string
  ): void;

  // --- shapes ---
  addShape(props: Partial<ShapeElement> & Pick<ShapeElement, 'id' | 'geometry'>): void;
  addLine(props: LineProps): void;
  replaceShape(geometry: ShapeGeometry): void;
  updateShapeGeometry(patch: ShapeGeometryPatch): void;
  swapLineMarkers(): void;
  /** 作用于选区内未锁定的图片，包括组内图片 */
  setImageMask(mask: ShapeGeometry | null): void;

  // --- text ---
  /** 选区内没有可修改的文字时返回 false */
  setTextStyle(patch: TextStylePatch): boolean;
  toggleTextStyle(toggle: TextToggle): boolean;
  startTextEditing(id?: string): boolean;
  stopTextEditing(): void;

  // --- fonts ---
  setFontCatalog(fonts: readonly FontResource[]): void;
  getFonts(): FontOption[];
  addFont(font: FontResource): void;
  /** 仍有文字使用时不删除，返回 false */
  removeFont(fontFamily: string): boolean;
  loadFont(fontFamily: string): Promise<void>;

  // --- guides ---
  setRulerVisible(visible: boolean): void;
  /** 标尺颜色，用于适配深色主题；每次调用整体替换，不写入文件 */
  setRulerColors(colors: Partial<RulerColors>): void;
  setSnapEnabled(enabled: boolean): void;
  addGuide(guide: GuideLine): void;
  removeGuide(id: string): void;

  // --- viewport ---
  getZoomRange(): { min: number; max: number };
  setZoom(zoom: number): void;
  zoomIn(): void;
  zoomOut(): void;
  zoomToFit(): void;
  zoomToActualSize(): void;
  /** 页面完整可见、无需平移时返回 false */
  panViewport(dx: number, dy: number): boolean;

  // --- createFabricEffectsPlugin ---
  applyImageCrop(id: string, crop: ImageCrop): void;
  applyImageFilters(id: string, filters: readonly ImageFilter[]): void;
  /** 为选区内未锁定的图片（包括组内图片）设置一个滤镜，保留每张图的其他滤镜。连续调整合并为一条历史 */
  setImageFilter(filter: ImageFilter): void;
  /** 移除选区内未锁定图片的某类滤镜 */
  removeImageFilter(type: string): void;
  applyImageStroke(id: string, stroke: Paint, strokeWidth: number): void;

  // --- createDrawPlugin ---
  startDrawing(tool: DrawTool): void;
  cancelDrawing(): void;

  // --- createImageCropPlugin ---
  startImageCrop(id?: string): boolean;
  finishImageCrop(): boolean;
  /** 放弃本次裁剪，不产生历史 */
  cancelImageCrop(): boolean;
  resetImageCrop(id?: string): boolean;
  isImageCropping(): boolean;
  cropSelectedImagesToSquare(): boolean;

  // --- createInpaintPlugin ---
  startInpaint(id?: string): boolean;
  stopInpaint(): void;
  setInpaintMode(mode: 'brush' | 'rect' | 'lasso' | 'eraser'): void;
  setInpaintBrush(size: number): void;
  undoInpaint(): void;
  redoInpaint(): void;
  exportInpaint(): Promise<{ mask: string; image: string } | null>;
  applyInpaintResult(src: string): boolean;
}
