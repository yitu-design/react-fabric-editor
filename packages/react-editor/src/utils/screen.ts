/**
 * 屏幕/设备检测工具模块
 *
 * 提供移动端断点判断、响应式 CSS 生成、触屏检测、以及响应式 React Hook
 */

import { useState, useEffect } from 'react';

/** 移动端断点宽度（px） */
export const MOBILE_BREAKPOINT = 768;

/**
 * 判断当前是否为移动端
 * - 视口宽度 < 768
 * - 或 DOM 中存在 `.yd-mobile`（用于强制移动端模式，需与 mobileStyle 一致）
 */
export const isMobile = () =>
  window.innerWidth < MOBILE_BREAKPOINT ||
  (typeof document !== 'undefined' && !!document.querySelector('.yd-mobile'));

/** 判断当前设备是否支持触屏 */
export const isTouchDevice = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;

/**
 * 生成同时兼容媒体查询和 CSS 类名的移动端样式
 * - @media 响应视口宽度（与 isMobile 一致：width < 768）
 * - .yd-mobile 响应父容器类名（用于强制移动端模式）
 */
export const mobileStyle = (cssRules: string): string => `
  @media (width < ${MOBILE_BREAKPOINT}px) {
    ${cssRules}
  }

  .yd-mobile & {
    ${cssRules}
  }
`;

/**
 * React Hook：监听窗口大小变化，返回当前是否为移动端
 * 自动添加/移除 resize 事件监听
 */
export const useMobile = (): boolean => {
  const [mobile, setMobile] = useState(isMobile());

  useEffect(() => {
    const handleResize = () => {
      setMobile(isMobile());
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return mobile;
};
