import { shapeGeometryToSvgPath } from '@ydesign/core/headless';
import { getShapeGeometry, type PathPoolItem } from '@/config';
import { translate } from '@/utils/l10n';
import { cn } from '@/lib/utils';

/** 形状的默认宽高比（宽 / 高） */
export const getShapeAspect = ({ aspect, viewBox }: PathPoolItem) => aspect ?? viewBox[0] / viewBox[1];

type ShapeGridProps = {
  shapes: readonly PathPoolItem[];
  getLabel: (index: number) => string;
  isActive?: (shape: PathPoolItem) => boolean;
  onPick: (shape: PathPoolItem) => void;
  className?: string;
};

/** 形状网格，插入、替换和图片蒙版共用。缩略图由几何生成，与画布上的结果一致 */
export function ShapeGrid({ shapes, getLabel, isActive, onPick, className }: ShapeGridProps) {
  return (
    <div className={cn('grid grid-cols-4 gap-1', className)}>
      {shapes.map((shape, index) => {
        const geometry = getShapeGeometry(shape);
        const aspect = getShapeAspect(shape);
        const [width, height] = geometry.kind === 'path' ? geometry.viewBox : aspect >= 1 ? [100, 100 / aspect] : [100 * aspect, 100];
        return (
          <button
            type="button"
            key={index}
            aria-label={getLabel(index)}
            aria-pressed={isActive?.(shape)}
            className="yd-close-panel flex aspect-square cursor-pointer items-center justify-center rounded-md outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:ring-2 aria-pressed:ring-ring"
            onClick={() => onPick(shape)}
          >
            <svg className="size-12 overflow-visible" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
              <path d={shapeGeometryToSvgPath(geometry, width, height)} className="fill-muted-foreground/40" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

export const getShapeGroupLabel = ({ labelKey, name }: { labelKey?: string; name: string }) => (labelKey ? translate(labelKey) : name);
