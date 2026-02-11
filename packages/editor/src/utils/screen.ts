import { useState, useEffect } from 'react';

export const MOBILE_BREAKPOINT = 768;

export const isMobile = () => window.innerWidth <= MOBILE_BREAKPOINT;

export const mobileStyle = (e: string) => `
@media (max-width: ${MOBILE_BREAKPOINT}px) {
  ${e}
  .ydesign-editor-mobile & {
    ${e}
  }
}
`;

export const useMobile = () => {
  // 使用 useState 钩子来存储设备是否为移动设备的状态
  const [isMobileState, setIsMobileState] = useState(isMobile());

  useEffect(() => {
    // 定义一个处理 resize 事件的函数
    const handleResize = () => {
      setIsMobileState(isMobile());
    };

    // 添加 resize 事件监听器
    window.addEventListener('resize', handleResize);

    return () => {
      // 返回一个清理函数，在组件卸载时移除事件监听器
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // 返回当前的 isMobileState
  return isMobileState;
};
