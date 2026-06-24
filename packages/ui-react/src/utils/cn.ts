import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * 类名合并工具：clsx 处理条件合并，twMerge 解决 Tailwind class 冲突。
 * ui-react 内部组件主要用 plain CSS class 而非 Tailwind，但消费方
 * 通过 className prop 注入 Tailwind class 时，twMerge 仍能正确处理。
 */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
