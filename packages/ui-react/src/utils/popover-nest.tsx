import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';

const PopoverNestContext = createContext(0);

/** 标记子树处于第几层嵌套 Popover 内（溢出菜单 = 1，其内的特效面板 = 2 …） */
export const PopoverNestProvider = ({ level, children }: { level: number; children: ReactNode }) => (
  <PopoverNestContext.Provider value={level}>{children}</PopoverNestContext.Provider>
);

export const usePopoverNestLevel = (): number => useContext(PopoverNestContext);

const NEST_Z_STEP = 10;

/** 按嵌套层级计算 Popover 的 z-index */
export const popoverNestZIndex = (level: number): CSSProperties['zIndex'] | undefined =>
  level > 0 ? `calc(var(--ydl-z-popover) + ${level * NEST_Z_STEP})` : undefined;

/** ColorPicker 弹层始终比当前嵌套层高一级 */
export const colorPickerNestZIndex = (level: number): CSSProperties['zIndex'] =>
  `calc(var(--ydl-z-popover) + ${(level + 1) * NEST_Z_STEP})`;
