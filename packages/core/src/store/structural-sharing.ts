import type { DesignPage, EditorDocument } from '../models/schema';

function shallowEqual(a: object, b: object): boolean {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(key => Object.hasOwn(b, key) && Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
  );
}

const sameItems = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((item, i) => item === b[i]);

/** 复制文档、页面和图层列表，供事务增删替换。元素仍是共享引用，只能整体替换，不能原地修改。 */
export function copyDocument(doc: EditorDocument): EditorDocument {
  return { ...doc, pages: doc.pages.map(page => ({ ...page, children: [...page.children] })) };
}

/** 内容未变的页面和图层列表沿用旧引用，只读取它们的订阅者不会被无关修改唤醒。 */
export function shareUnchanged(prev: EditorDocument, next: EditorDocument): EditorDocument {
  const prevPages = new Map(prev.pages.map(page => [page.id, page]));
  const pages = next.pages.map((page): DesignPage => {
    const old = prevPages.get(page.id);
    if (!old || old === page) return page;
    const shared = sameItems(old.children, page.children) ? { ...page, children: old.children } : page;
    return shallowEqual(old, shared) ? old : shared;
  });
  return { ...next, pages: sameItems(prev.pages, pages) ? prev.pages : pages };
}
