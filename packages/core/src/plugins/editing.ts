import { deepClone } from '../document/document';
import type { DesignElement, DesignPage, GroupElement } from '../models/schema';
import { definePlugin, type EditorPlugin } from '../plugin/types';

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

/**
 * 通用编辑插件（与渲染器无关）：
 * 组合/解组、锁定/解锁、图层排序、对齐、视口缩放以及多页管理。
 */
export function createEditingPlugin(): EditorPlugin {
  return definePlugin({
    name: 'editing',
    setup(ctx) {
      const getActivePage = (): DesignPage | undefined => {
        const s = ctx.getState();
        return s.document.pages.find(p => p.id === s.session.activePageId);
      };

      // 全选当前页全部可见元素
      ctx.registerCommand('selectAll', () => {
        const page = getActivePage();
        if (!page) return;
        const ids = page.children.filter(el => el.visible).map(el => el.id);
        ctx.select(ids);
      });

      // 添加图片元素
      ctx.registerCommand(
        'addImage',
        (props: { id: string; src: string; x?: number; y?: number; width?: number; height?: number }) => {
          ctx.transaction(tx => {
            tx.addElement({
              id: props.id,
              type: 'image',
              src: props.src,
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

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const el of selected) {
          minX = Math.min(minX, el.x);
          minY = Math.min(minY, el.y);
          maxX = Math.max(maxX, el.x + el.width);
          maxY = Math.max(maxY, el.y + el.height);
        }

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
          tx.addElement(group);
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

        const restored: DesignElement[] = target.children.map(child => ({
          ...deepClone(child),
          x: target.x + child.x,
          y: target.y + child.y,
        }));

        ctx.transaction(tx => {
          tx.removeElement(target.id);
          for (const child of restored) tx.addElement(child);
        });
        const newIds = restored.map(c => c.id);
        ctx.select(newIds);
        return newIds;
      });

      // 对齐（相对选区包围盒，单选时相对页面）
      ctx.registerCommand('alignSelection', (mode: AlignMode) => {
        const page = getActivePage();
        const ids = ctx.getState().session.selectionIds;
        if (!page || ids.length === 0) return;

        const targets = page.children.filter(el => ids.includes(el.id) && !el.locked);
        if (targets.length === 0) return;

        const bounds =
          targets.length === 1
            ? { minX: 0, minY: 0, maxX: page.width, maxY: page.height }
            : {
                minX: Math.min(...targets.map(t => t.x)),
                minY: Math.min(...targets.map(t => t.y)),
                maxX: Math.max(...targets.map(t => t.x + t.width)),
                maxY: Math.max(...targets.map(t => t.y + t.height)),
              };

        ctx.transaction(tx => {
          for (const el of targets) {
            if (mode === 'left') tx.updateElement(el.id, { x: bounds.minX });
            else if (mode === 'right') tx.updateElement(el.id, { x: bounds.maxX - el.width });
            else if (mode === 'center') tx.updateElement(el.id, { x: (bounds.minX + bounds.maxX - el.width) / 2 });
            else if (mode === 'top') tx.updateElement(el.id, { y: bounds.minY });
            else if (mode === 'bottom') tx.updateElement(el.id, { y: bounds.maxY - el.height });
            else if (mode === 'middle') tx.updateElement(el.id, { y: (bounds.minY + bounds.maxY - el.height) / 2 });
          }
        });
      });

      // 视口缩放
      ctx.registerCommand('setZoom', (zoom: number) => {
        const vp = ctx.getState().session.viewport;
        ctx.setViewport({ ...vp, zoom: Math.max(0.05, Math.min(20, zoom)) });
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
        (patch: { width?: number; height?: number; background?: string; name?: string }) => {
          const state = ctx.getState();
          const activePage = state.document.pages.find(p => p.id === state.session.activePageId);
          if (!activePage) return;
          const nextWidth =
            patch.width !== undefined ? Math.max(100, Math.min(8000, Math.round(patch.width))) : activePage.width;
          const nextHeight =
            patch.height !== undefined ? Math.max(100, Math.min(8000, Math.round(patch.height))) : activePage.height;
          ctx.transaction(tx => {
            tx.updatePage(activePage.id, {
              ...patch,
              width: nextWidth,
              height: nextHeight,
            });
          });
        }
      );
    },
  });
}
