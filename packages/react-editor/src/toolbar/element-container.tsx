import { useState, useRef, useLayoutEffect, type MouseEventHandler } from 'react';
import styled from 'styled-components';
import { mobileStyle } from '../utils/screen';
import { OverflowList } from 'react-overflow-list';
import { Ellipsis } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { ToolbarComponents } from './registry';

const Container = styled.div`
  display: flex;
  height: 50px;
  align-items: center;
  float: left;
  overflow: hidden;
  max-width: 100%;
  box-sizing: border-box;
  user-select: auto;

  ${mobileStyle(`
     width: auto !important;
  `)}
`;

export const extendToolbar = ({
  type,
  usedItems,
  components = {},
}: {
  type: string;
  usedItems: Array<string | undefined>;
  components?: ToolbarComponents;
}) => {
  const newItems: string[] = [];
  Object.keys(components).forEach(name => {
    if (0 === name.toLowerCase().indexOf(type)) {
      if (name.toLowerCase() !== type) {
        if (components[name]) {
          if (!usedItems.includes(name)) {
            newItems.push(name);
          }
        } else {
          console.error(`error: Toolbar has invalid React component "${name}"`);
        }
      }
    }
  });

  // 返回一个数组，首先包含所有已存在的项（过滤掉空值），然后是新的项
  return usedItems.filter(item => Boolean(item)).concat(newItems);
};

type ElementContainerProps = { items: any; itemRender: any; onMouseDown?: MouseEventHandler<HTMLDivElement> };

/** 按父元素的剩余宽度折叠工具，须直接放在有布局宽度的父元素里（不能是 display: contents）。 */
export const ElementContainer = ({ items, itemRender, onMouseDown }: ElementContainerProps) => {
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateContainerWidth = () => {
    if (null === containerRef.current) {
      return;
    }

    const parentElement = containerRef.current.parentElement;
    if (!parentElement) return;

    let siblingsWidth = 0;
    Array.from(parentElement?.children || []).forEach(child => {
      if (child !== containerRef.current) {
        siblingsWidth += (child as HTMLElement).offsetWidth;
      }
    });

    const newWidth = Math.max(20, parentElement.offsetWidth - siblingsWidth - 10);
    // setContainerWidth(newWidth);
    setContainerWidth(prev => (prev !== newWidth ? newWidth : prev)); // 只有变化时才更新
  };

  //   useLayoutEffect(() => {
  //     updateContainerWidth();
  //   });

  useLayoutEffect(() => {
    // 挂载时先测量一次，避免初始闪烁
    updateContainerWidth();

    const parent = containerRef.current?.parentElement;
    const parentElement = null == parent ? void 0 : parent.parentElement;
    if (window.ResizeObserver) {
      const resizeObserver = new ResizeObserver(updateContainerWidth);
      if (parent) resizeObserver.observe(parent);
      if (parentElement) resizeObserver.observe(parentElement);

      // MutationObserver 用来监听 DOM 结构或样式变化
      const mutationObserver = new MutationObserver(updateContainerWidth);

      if (parent) {
        mutationObserver.observe(parent, {
          childList: true, // 监听子节点增删
          subtree: true, // 监听所有后代节点
          attributes: true, // 监听属性变化
          attributeFilter: ['style', 'class'], // 只监听 style 和 class
        });
      }

      // 清理函数
      return () => {
        resizeObserver.disconnect();
        mutationObserver.disconnect();
      };
    } else {
      // 如果不支持 ResizeObserver，使用轮询
      const intervalId = setInterval(updateContainerWidth, 100);
      return () => clearInterval(intervalId);
    }
  }, []);

  //   console.log('containerWidth ---> ', containerWidth);

  return (
    <Container
      ref={containerRef}
      style={{ width: containerWidth ?? 'auto' }}
      className="flex-shrink-0 overflow-hidden"
      onMouseDown={onMouseDown}
    >
      {containerWidth !== null && (
        <OverflowList
          key={containerWidth} // ✅ 宽度变化时强制重新渲染
          className="flex w-full items-center gap-2"
          collapseFrom="end"
          items={items}
          minVisibleItems={0}
          itemRenderer={itemRender}
          overflowRenderer={(items: string[]) => {
            return (
              <Popover>
                <PopoverTrigger
                  className={cn(
                    buttonVariants({
                      variant: 'ghost',
                      size: 'icon',
                    })
                  )}
                  aria-label="更多工具"
                  onMouseDownCapture={event => {
                    event.preventDefault();
                  }}
                >
                  <Ellipsis />
                </PopoverTrigger>
                <PopoverContent side="bottom" align="center" className="w-auto p-2">
                  <div className="flex gap-1.5">{items.map(item => itemRender(item))}</div>
                </PopoverContent>
              </Popover>
            );
          }}
        />
      )}
    </Container>
  );
};
