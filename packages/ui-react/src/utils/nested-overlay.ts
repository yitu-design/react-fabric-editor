/**
 * 检测交互是否发生在「嵌套 portaled 浮层」内。
 *
 * 迁移期 react-editor 仍在 Popover 内混用 antd ColorPicker / Select 等组件，
 * 它们的弹层默认 portal 到 body，不在 Popover content DOM 子树内。
 * 若不拦截，Ark Popover 的 interact-outside 会误判并关闭父层。
 */
const NESTED_OVERLAY_SELECTORS = [
  '.ydl-popover[data-nest-level]',
  '.ydl-color-picker-popover',
  '.ydl-color-picker__popup',
  '.ant-color-picker',
  '.ant-select-dropdown',
  '.ant-dropdown',
  '.ant-picker-dropdown',
  '.ant-tooltip',
  '.ant-modal-wrap',
  '.ant-image-preview-wrap',
  '.ant-cascader-dropdown',
  '.ant-tree-select-dropdown',
].join(', ');

export const getInteractOutsideTarget = (event: Event): Element | null => {
  const custom = event as CustomEvent<{ target?: EventTarget }>;
  const detailTarget = custom.detail?.target;
  if (detailTarget instanceof Element) return detailTarget;
  if (event.target instanceof Element) return event.target;
  if ('composedPath' in event && typeof event.composedPath === 'function') {
    const path = event.composedPath();
    const first = path[0];
    if (first instanceof Element) return first;
  }
  return null;
};

export const isNestedPortaledOverlay = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) return false;
  return !!target.closest(NESTED_OVERLAY_SELECTORS);
};

export const shouldIgnoreInteractOutside = (event: Event): boolean => {
  return isNestedPortaledOverlay(getInteractOutsideTarget(event));
};
