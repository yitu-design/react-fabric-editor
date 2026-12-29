import { nanoid } from 'nanoid';
import { deepClone } from '../utils/clone';
import { detachFromGroup, getElementBounds, mirrorElement, roundGeometry, unionBounds } from '../models/geometry';
import { normalizePaint } from '../models/paint';
import {
  GEOMETRY_EPSILON,
  createTextElement,
  type DesignElement,
  type DesignPage,
  type GroupElement,
  type Paint,
  type TextElement,
} from '../models/schema';
import { resolveStylePatch, resolveUnlockedPatch, type StylePatch } from '../models/style';
import { applyTextStyle } from '../models/text';
import { definePlugin, type EditorPlugin } from '../plugin/types';

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type DistributeDirection = 'horizontal' | 'vertical';
export type FlipDirection = 'horizontal' | 'vertical';
export type ArrangeMode = 'forward' | 'backward' | 'front' | 'back';

/** 深拷贝元素并为自身及全部后代分配新 id */
function cloneWithNewIds(el: DesignElement): DesignElement {
  const cloned = { ...deepClone(el), id: `${el.type}-${nanoid(10)}` };
  return cloned.type === 'group' ? { ...cloned, children: cloned.children.map(cloneWithNewIds) } : cloned;
}

/**
 * 通用编辑插件（与渲染器无关）：
 * 组合/解组、锁定/解锁、图层排序、对齐/分布、复制/删除、翻转、样式、透明度以及多页管理。
 * 选区类命令每次调用只产生一条历史；锁定元素不参与移动、对齐、分布、样式与透明度调整。
 */
export function createEditingPlugin(): EditorPlugin {
  return definePlugin({
    name: 'editing',
    setup(ctx) {
      const getActivePage = (): DesignPage | undefined => {
        const s = ctx.getState();
        return s.document.pages.find(p => p.id === s.session.activePageId);
      };

      /** 当前选中的元素，按图层顺序（自下而上）排列 */
      const getSelected = (): DesignElement[] => {
        const ids = new Set(ctx.getState().session.selectionIds);
        return getActivePage()?.children.filter(el => ids.has(el.id)) ?? [];
      };

      // 全选当前页可见且未锁定的元素（锁定项仍可单击选中，但不参与全选/框选）
      ctx.registerCommand('selectAll', () => {
        const page = getActivePage();
        if (!page) return;
        const ids = page.children.filter(el => el.visible && !el.locked).map(el => el.id);
        ctx.select(ids);
      });

      // 添加文字元素
      ctx.registerCommand('addText', (props: Partial<TextElement> & Pick<TextElement, 'id'>) => {
        ctx.transaction(tx => {
          tx.addElement(createTextElement(props));
        });
      });

      // 添加图片元素
      ctx.registerCommand(
        'addImage',
        (props: { id: string; src: string; originalSrc?: string; x?: number; y?: number; width?: number; height?: number }) => {
          ctx.transaction(tx => {
            tx.addElement({
              id: props.id,
              type: 'image',
              src: props.src,
              ...(props.originalSrc ? { originalSrc: props.originalSrc } : {}),
              x: props.x ?? 100,
              y: props.y ?? 100,
              width: props.width ?? 180,
              height: props.height ?? 120,
              rotation: 0,
              scaleX: 1,
              scaleY: 1,
              opacity: 1,
              visible: true,
              locked: false,
            });
          });
        }
      );

      // 锁定 / 解锁
      ctx.registerCommand('lockSelection', () => {
        const ids = ctx.getState().session.selectionIds;
        if (ids.length === 0) return;
        ctx.transaction(tx => {
          for (const id of ids) tx.updateElement(id, { locked: true });
        });
      });

      ctx.registerCommand('unlockSelection', () => {
        const ids = ctx.getState().session.selectionIds;
        if (ids.length === 0) return;
        ctx.transaction(tx => {
          for (const id of ids) tx.updateElement(id, { locked: false });
        });
      });

      // 图层排序
      ctx.registerCommand('reorderElement', (id: string, toIndex: number) => {
        ctx.transaction(tx => {
          tx.reorderElement(id, toIndex);
        });
      });

      // 组合选区
      ctx.registerCommand('groupSelection', (groupId = `group-${Date.now()}`) => {
        const page = getActivePage();
        const ids = ctx.getState().session.selectionIds;
        if (!page || ids.length < 2) return null;

        const selected = page.children.filter(el => ids.includes(el.id));
        if (selected.length < 2) return null;

        const { minX, minY, maxX, maxY } = unionBounds(selected.map(getElementBounds));
        // 组合后占据原先最上层选中元素的图层位置
        const topIndex = page.children.indexOf(selected[selected.length - 1]);

        const group: GroupElement = {
          id: groupId,
          type: 'group',
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
          visible: true,
          locked: false,
          children: selected.map(el => ({
            ...deepClone(el),
            x: el.x - minX,
            y: el.y - minY,
          })),
        };

        ctx.transaction(tx => {
          for (const el of selected) tx.removeElement(el.id);
          tx.addElement(group, page.id, topIndex - selected.length + 1);
        });
        ctx.select([group.id]);
        return group.id;
      });

      // 解组
      ctx.registerCommand('ungroupSelection', () => {
        const page = getActivePage();
        const ids = ctx.getState().session.selectionIds;
        if (!page || ids.length !== 1) return [];

        const target = page.children.find(el => el.id === ids[0]);
        if (!target || target.type !== 'group') return [];

        const index = page.children.indexOf(target);
        const restored = target.children.map(child => detachFromGroup(target, deepClone(child)));

        ctx.transaction(tx => {
          tx.removeElement(target.id);
          restored.forEach((child, i) => tx.addElement(child, page.id, index + i));
        });
        const newIds = restored.map(c => c.id);
        ctx.select(newIds);
        return newIds;
      });

      // 对齐：按旋转、缩放后的包围盒计算；多选相对选区，单选相对页面
      ctx.registerCommand('alignSelection', (mode: AlignMode) => {
        const page = getActivePage();
        const selected = getSelected();
        const targets = selected.filter(el => !el.locked);
        if (!page || targets.length === 0) return;

        const area =
          selected.length === 1
            ? { minX: 0, minY: 0, maxX: page.width, maxY: page.height }
            : unionBounds(selected.map(getElementBounds));

        ctx.transaction(tx => {
          for (const el of targets) {
            const b = getElementBounds(el);
            let dx = 0;
            let dy = 0;
            if (mode === 'left') dx = area.minX - b.minX;
            else if (mode === 'right') dx = area.maxX - b.maxX;
            else if (mode === 'center') dx = (area.minX + area.maxX - b.minX - b.maxX) / 2;
            else if (mode === 'top') dy = area.minY - b.minY;
            else if (mode === 'bottom') dy = area.maxY - b.maxY;
            else if (mode === 'middle') dy = (area.minY + area.maxY - b.minY - b.maxY) / 2;
            if (Math.abs(dx) < GEOMETRY_EPSILON && Math.abs(dy) < GEOMETRY_EPSILON) continue;
            tx.updateElement(el.id, { x: roundGeometry(el.x + dx), y: roundGeometry(el.y + dy) });
          }
        });
      });

      // 均匀分布：首尾元素不动，中间元素之间的间距相等（至少 3 个未锁定元素）
      ctx.registerCommand('distributeSelection', (direction: DistributeDirection) => {
        const horizontal = direction === 'horizontal';
        const items = getSelected()
          .filter(el => !el.locked)
          .map(el => {
            const b = getElementBounds(el);
            return horizontal
              ? { el, start: b.minX, size: b.maxX - b.minX }
              : { el, start: b.minY, size: b.maxY - b.minY };
          })
          .sort((a, b) => a.start + a.size / 2 - (b.start + b.size / 2));
        if (items.length < 3) return;

        const last = items[items.length - 1];
        const span = last.start + last.size - items[0].start;
        const gap = (span - items.reduce((sum, item) => sum + item.size, 0)) / (items.length - 1);

        ctx.transaction(tx => {
          let cursor = items[0].start;
          for (const { el, start, size } of items) {
            const delta = cursor - start;
            cursor += size + gap;
            if (Math.abs(delta) < GEOMETRY_EPSILON) continue;
            tx.updateElement(
              el.id,
              horizontal ? { x: roundGeometry(el.x + delta) } : { y: roundGeometry(el.y + delta) }
            );
          }
        });
      });

      // 复制选区：副本置于顶层、整体偏移并成为新选区，返回新元素 id
      ctx.registerCommand('duplicateSelection', (offset = 20): string[] => {
        const copies = getSelected().map(el => {
          const copy = cloneWithNewIds(el);
          return { ...copy, x: copy.x + offset, y: copy.y + offset };
        });
        if (copies.length === 0) return [];
        ctx.transaction(tx => {
          for (const copy of copies) tx.addElement(copy);
        });
        const ids = copies.map(el => el.id);
        ctx.select(ids);
        return ids;
      });

      ctx.registerCommand('deleteSelection', () => {
        const ids = getSelected().map(el => el.id);
        if (ids.length === 0) return;
        ctx.transaction(tx => {
          for (const id of ids) tx.removeElement(id);
        });
      });

      // 透明度（0 ~ 1）：连续拖动滑杆会合并为一条历史
      ctx.registerCommand('setSelectionOpacity', (value: number) => {
        if (!Number.isFinite(value)) return;
        const opacity = Math.max(0, Math.min(1, value));
        const targets = getSelected().filter(el => !el.locked && el.opacity !== opacity);
        if (targets.length === 0) return;
        ctx.transaction(
          tx => {
            for (const el of targets) tx.updateElement(el.id, { opacity });
          },
          { mergeKey: `opacity:${targets.map(el => el.id).join(',')}` }
        );
      });

      // 翻转：单选沿元素自身的轴原地翻转；多选以选区中心整体镜像。锁定元素不参与
      ctx.registerCommand('flipSelection', (direction: FlipDirection) => {
        const targets = getSelected().filter(el => !el.locked);
        if (targets.length === 0) return;
        const horizontal = direction === 'horizontal';
        const b = unionBounds(targets.map(getElementBounds));
        const axis = horizontal ? (b.minX + b.maxX) / 2 : (b.minY + b.maxY) / 2;
        ctx.transaction(tx => {
          for (const el of targets) {
            if (targets.length > 1) tx.updateElement(el.id, mirrorElement(el, direction, axis));
            else tx.updateElement(el.id, horizontal ? { flipX: !el.flipX } : { flipY: !el.flipY });
          }
        });
      });

      // 填充、描边、圆角、投影：只作用于支持该样式的未锁定元素；连续调整同一样式合并为一条历史。
      // 选中组时作用于组内元素，投影属于组整体，不下发给组内元素
      ctx.registerCommand('setSelectionStyle', (patch: StylePatch) => {
        const updates = getSelected()
          .map(root => ({
            id: root.id,
            patch: resolveUnlockedPatch(root, (el, nested) => {
              const own = nested ? { ...patch, shadow: undefined } : patch;
              return el.type === 'text' ? resolveTextPatch(el, own) : resolveStylePatch(el, own);
            }),
          }))
          .filter(update => update.patch);
        if (updates.length === 0) return;
        ctx.transaction(
          tx => {
            for (const update of updates) tx.updateElement(update.id, update.patch!);
          },
          { mergeKey: `style:${Object.keys(patch).sort().join('+')}:${updates.map(u => u.id).join(',')}` }
        );
      });

      /** 文字的颜色与描边可能只作用于正在编辑的选中部分，其余样式与普通元素一致 */
      function resolveTextPatch(el: TextElement, { fill, stroke, strokeWidth, shadow }: StylePatch): Partial<DesignElement> | null {
        const editing = ctx.getState().session.overlay?.textEditing;
        const text = applyTextStyle(el, { fill, stroke, strokeWidth }, editing?.elementId === el.id ? editing : null);
        const rest = resolveStylePatch(el, { shadow });
        return text || rest ? ({ ...rest, ...text } as Partial<DesignElement>) : null;
      }

      // 选区图层调整：多选时保持彼此的相对顺序
      ctx.registerCommand('arrangeSelection', (mode: ArrangeMode) => {
        const page = getActivePage();
        const selected = getSelected();
        if (!page || selected.length === 0) return;
        const ids = new Set(selected.map(el => el.id));
        const order = [...page.children];
        if (mode === 'front' || mode === 'back') {
          const rest = order.filter(el => !ids.has(el.id));
          order.splice(0, order.length, ...(mode === 'front' ? [...rest, ...selected] : [...selected, ...rest]));
        } else {
          const step = mode === 'forward' ? 1 : -1;
          const start = mode === 'forward' ? order.length - 2 : 1;
          for (let i = start; i >= 0 && i < order.length; i -= step) {
            if (ids.has(order[i].id) && !ids.has(order[i + step].id)) {
              [order[i], order[i + step]] = [order[i + step], order[i]];
            }
          }
        }
        ctx.transaction(tx => order.forEach((el, index) => tx.reorderElement(el.id, index)));
      });

      // 多页操作
      ctx.registerCommand('addPage', (page: DesignPage, index?: number) => {
        ctx.transaction(tx => {
          tx.addPage(page, index);
        });
      });

      ctx.registerCommand('removePage', (pageId: string) => {
        ctx.transaction(tx => {
          tx.removePage(pageId);
        });
      });

      ctx.registerCommand('movePage', (fromIndex: number, toIndex: number) => {
        ctx.transaction(tx => {
          tx.movePage(fromIndex, toIndex);
        });
      });

      ctx.registerCommand('setActivePage', (pageId: string) => {
        ctx.setActivePage(pageId);
      });

      ctx.registerCommand(
        'updatePage',
        (
          patch: { width?: number; height?: number; background?: Paint; name?: string; unit?: string; dpi?: number },
          mergeKey?: string
        ) => {
          const state = ctx.getState();
          const activePage = state.document.pages.find(p => p.id === state.session.activePageId);
          if (!activePage) return;
          if ([patch.width, patch.height].some(value => value !== undefined && !Number.isFinite(value))) {
            throw new Error('Invalid page dimensions');
          }
          const nextWidth =
            patch.width !== undefined ? Math.max(100, Math.min(8000, Math.round(patch.width))) : activePage.width;
          const nextHeight =
            patch.height !== undefined ? Math.max(100, Math.min(8000, Math.round(patch.height))) : activePage.height;
          const background =
            patch.background !== undefined
              ? normalizePaint(patch.background, activePage.background, activePage)
              : undefined;
          ctx.transaction(
            tx => {
              // 尺寸以像素存入页面，计量单位和 DPI 属于整份设计稿，合并为一次撤销。
              tx.setDocumentSettings({ unit: patch.unit, dpi: patch.dpi });
              if (patch.name === undefined && background === undefined && nextWidth === activePage.width && nextHeight === activePage.height) return;
              tx.updatePage(activePage.id, {
                ...(patch.name !== undefined ? { name: patch.name } : {}),
                ...(background !== undefined ? { background } : {}),
                width: nextWidth,
                height: nextHeight,
              });
            },
            mergeKey ? { mergeKey } : undefined
          );
        }
      );
    },
  });
}
