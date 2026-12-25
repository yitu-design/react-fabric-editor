import type React from 'react';

/**
 * 工具栏组件注册表。
 * 这是一个不依赖任何其他包内模块的叶子模块：`config.ts` 和 `toolbar.tsx` 都引用它，
 * 避免 config（形状库等静态数据）与 toolbar（组件）互相导入导致初始化顺序循环。
 */
export const toolbarComponents: Record<string, React.FC<any>> = {};

/** 注册或替换某种元素类型的工具栏，可以作为某些元素全部替换工具栏的场景。 */
export function registerToolbarComponent(type: string, reactComponent: React.FC<any>) {
  toolbarComponents[type === 'textbox' ? 'text' : type] = reactComponent;
}

export function getToolbarComponent(type?: string) {
  return type ? toolbarComponents[type] : undefined;
}
