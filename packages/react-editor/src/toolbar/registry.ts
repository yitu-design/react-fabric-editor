import type { ComponentType } from 'react';
import type { StoreType } from '../model/store';

export interface ToolbarControlProps {
  store: StoreType;
}

export interface ElementToolbarProps {
  store: StoreType;
  components?: ToolbarComponents;
}

/** 传给 `<Toolbar components={...} />` 的槽位覆盖与扩展。 */
export interface ToolbarComponents {
  ActionControls?: ComponentType<ToolbarControlProps>;
  Position?: ComponentType<ToolbarControlProps>;
  Opacity?: ComponentType<ToolbarControlProps>;
  Angle?: ComponentType<ToolbarControlProps>;
  Lock?: ComponentType<ToolbarControlProps>;
  Duplicate?: ComponentType<ToolbarControlProps>;
  Remove?: ComponentType<ToolbarControlProps>;
  History?: ComponentType<ToolbarControlProps>;
  Group?: ComponentType<ToolbarControlProps>;
  /** 元素工具栏的槽位替换或按前缀追加（如 `Text*`、`Image*`、`Figure*`、`Default*`）。 */
  [name: string]: ComponentType<any> | undefined;
}

/** 按元素类型整栏替换的工具栏映射；传给 `<Toolbar toolbars={...} />` 时仅作用于当前实例。 */
export type ToolbarRegistry = Record<string, ComponentType<ElementToolbarProps> | undefined>;

/**
 * 全局默认工具栏注册表。
 * 保持为不依赖其他包内运行时的叶子模块，避免循环引用。
 */
export const toolbarComponents: ToolbarRegistry = {};

/** 注册或替换某种元素类型的全局默认工具栏；多实例隔离请改用 `<Toolbar toolbars={...} />`。 */
export function registerToolbarComponent(type: string, reactComponent: ComponentType<ElementToolbarProps>) {
  toolbarComponents[type] = reactComponent;
}

export function getToolbarComponent(type?: string) {
  return type ? toolbarComponents[type] : undefined;
}
