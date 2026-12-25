import type { DesignElement, ImageElement, ShapeGeometry } from '@ydesign/core/headless';
import type { StoreType } from '../model/store';
import { useState, type ComponentType } from 'react';
import { observer } from 'mobx-react-lite';
import { Crop } from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PathShapeLibs } from '@/config';
import { translate } from '@/utils/l10n';
import { useOverlay, useSelection } from '../hooks';
import { getCrop, getImageSize } from '../utils/image';
import { extendToolbar, ElementContainer } from './element-container';
import { FiltersPicker } from './filters-picker';
import { FlipButton } from './flip-button';
import type { ElementToolbarProps } from './registry';

type ImageProps = { element: ImageElement; store: StoreType };
type ImageTool = ComponentType<ImageProps & { elements: ImageElement[] }>;
type Props = ElementToolbarProps;

export const ImageFitToBackground = observer(({ element, store }: ImageProps) => {
  const [loading, setLoading] = useState(false);

  const fitToPage = async () => {
    const { editor } = store;
    const pageId = editor.getState().session.activePageId;
    setLoading(true);
    try {
      // crop 使用预览图的源像素，不能用已经裁剪、缩放过的文档宽高。
      const source: { width: number; height: number } = await getImageSize(element.src);
      if (!(source.width > 0 && source.height > 0)) return;

      const { document, session } = editor.getState();
      if (session.activePageId !== pageId || !session.selectionIds.includes(element.id) || session.overlay?.croppingElementId) return;
      const page = document.pages.find(item => item.id === pageId);
      const image = page?.children.find(item => item.id === element.id);
      if (!page || image?.type !== 'image' || image.locked || image.src !== element.src) return;

      const bleed = 'bleed' in store && typeof store.bleed === 'number' ? store.bleed : 0;
      const width = page.width + 2 * bleed;
      const height = page.height + 2 * bleed;
      const crop = getCrop({ width, height }, source);
      editor.commands.updateElement(image.id, {
        x: -bleed,
        y: -bleed,
        width,
        height,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        skewX: 0,
        skewY: 0,
        crop: { x: crop.cropX, y: crop.cropY, width: crop.width, height: crop.height },
      } satisfies Partial<ImageElement>);
    } catch {
      toast.error(translate('sidePanel.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="ghost" disabled={loading || element.locked} onClick={fitToPage}>
      {translate('toolbar.fitToBackground')}
    </Button>
  );
});

export const ImageCrop = observer(({ element, store }: ImageProps) => {
  const overlay = useOverlay(store);
  const { commands } = store.editor;
  return (
    <Tooltip>
      <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={translate('toolbar.crop')}
          disabled={element.locked || !!overlay?.croppingElementId || !('startImageCrop' in commands)}
          onClick={() => commands.startImageCrop(element.id)}
        >
          <Crop size={16} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{translate('toolbar.crop')}</TooltipContent>
    </Tooltip>
  );
});

const shapes = PathShapeLibs.flatMap(group => group.children);

export const ImageClip = observer(({ element, store }: ImageProps) => {
  const setMask = (mask: ShapeGeometry | null) => store.editor.commands.setImageMask(mask);
  return element.mask ? (
    <Button variant="ghost" onClick={() => setMask(null)}>
      {translate('toolbar.removeClip')}
    </Button>
  ) : (
    <Popover>
      <PopoverTrigger className={buttonVariants({ variant: 'ghost' })} aria-label={translate('toolbar.clip')}>
        {translate('toolbar.clip')}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-[316px] p-2">
        <div className="grid max-h-[313px] grid-cols-4 gap-1 overflow-y-auto">
          {shapes.map((shape, index) => (
            <Button
              type="button"
              variant="ghost"
              className="aspect-square h-auto w-full p-2"
              key={index}
              aria-label={`选择裁剪形状 ${index + 1}`}
              onClick={() => setMask({ kind: 'path', d: shape.path, viewBox: shape.viewBox })}
            >
              <svg
                className="size-12 overflow-visible"
                viewBox={`0 0 ${shape.viewBox[0]} ${shape.viewBox[1]}`}
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              >
                <path d={shape.path} className="fill-muted-foreground/40" strokeMiterlimit={8} strokeLinecap="butt" />
              </svg>
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
});

const PROPS_MAP: Record<string, ImageTool> = {
  ImageFlip: FlipButton,
  ImageFilters: FiltersPicker,
  ImageFitToBackground,
  ImageClip,
  ImageCrop,
};

/** 选区内未锁定的图片，包括组内图片；锁定的组整体跳过 */
function collectImages(elements: readonly DesignElement[]): ImageElement[] {
  return elements.flatMap(el => (el.locked ? [] : el.type === 'group' ? collectImages(el.children) : el.type === 'image' ? [el] : []));
}

/** 依赖页面坐标或画布交互，不能用于组内图片 */
const TOP_LEVEL_TOOLS = ['ImageFitToBackground', 'ImageCrop'];

export const ImageToolbar = observer(({ store, components = {} }: Props) => {
  const { elements } = useSelection(store);
  const images = collectImages(elements);
  const element = images[0];
  if (!element) return null;

  const nested = !elements.includes(element);
  const usedItems = Object.keys(PROPS_MAP).filter(name => !nested || !TOP_LEVEL_TOOLS.includes(name));
  const items = extendToolbar({ type: 'image', usedItems, components });
  return (
    <ElementContainer
      items={items}
      itemRender={(key: string) => {
        const Tool = components[key] || PROPS_MAP[key];
        return Tool && <Tool elements={images} element={element} store={store} key={key} />;
      }}
    />
  );
});

export default ImageToolbar;
