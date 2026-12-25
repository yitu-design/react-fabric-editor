import { useLayoutEffect, useRef, useState, type MouseEventHandler, type ReactNode } from 'react';
import { Ellipsis } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { ToolbarComponents } from './registry';

export const extendToolbar = ({
  type,
  usedItems,
  components = {},
}: {
  type: string;
  usedItems: Array<string | undefined>;
  components?: ToolbarComponents;
}): string[] => {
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
  return [...usedItems.filter((item): item is string => Boolean(item)), ...newItems];
};

type ElementContainerProps = {
  items: string[];
  itemRender: (name: string) => ReactNode;
  onMouseDown?: MouseEventHandler<HTMLDivElement>;
};

const GAP = 8;
/** 「更多」按钮宽度，对应 size: 'icon' */
const MORE_WIDTH = 32;

/** 从左到右能完整放下的工具数量，放不下时为「更多」按钮留出位置 */
function countFitting(widths: number[], available: number) {
  let used = 0;
  let fitting = 0;
  for (const [index, width] of widths.entries()) {
    // 不渲染内容的工具不占位置
    if (width > 0) used += (used > 0 ? GAP : 0) + width;
    if (used + GAP + MORE_WIDTH <= available) fitting = index + 1;
  }
  return used <= available ? widths.length : fitting;
}

/**
 * 占满工具栏的剩余宽度，放不下的工具收进「更多」。须放在 flex 容器里。
 * 折叠数量只随可用宽度和工具宽度变化；修改元素属性只更新现有控件，不会卸载它们和已打开的弹层。
 */
export const ElementContainer = ({ items, itemRender, onMouseDown }: ElementContainerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const widthsRef = useRef(new Map<string, number>());
  const [visibleCount, setVisibleCount] = useState(items.length);
  const [moreOpen, setMoreOpen] = useState(false);
  const itemsKey = items.join('\n');
  const visible = items.slice(0, visibleCount);
  const overflow = items.slice(visibleCount);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const names = itemsKey ? itemsKey.split('\n') : [];
    const tools = [...container.querySelectorAll<HTMLElement>(':scope > [data-tool]')];
    const measure = () => {
      const widths = widthsRef.current;
      for (const tool of tools) widths.set(tool.dataset.tool!, Math.ceil(tool.getBoundingClientRect().width));
      // 新工具先全部展开量一次宽度；布局副作用在绘制前完成，不会闪烁
      if (names.some(name => !widths.has(name))) {
        setVisibleCount(names.length);
        return;
      }
      const next = countFitting(names.map(name => widths.get(name)!), container.clientWidth);
      // 「更多」打开时不把里面的工具移回外面，否则正在使用的控件会被卸载；关闭后再重算
      setVisibleCount(current => (moreOpen ? Math.min(current, next) : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    for (const tool of tools) observer.observe(tool);
    return () => observer.disconnect();
  }, [itemsKey, visibleCount, moreOpen]);

  const renderTool = (name: string) => (
    <div key={name} data-tool={name} className="flex shrink-0 items-center empty:hidden">
      {itemRender(name)}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="flex h-[50px] flex-[1_1_0] items-center gap-2 overflow-hidden"
      style={{ minWidth: MORE_WIDTH }}
      onMouseDown={onMouseDown}
    >
      {visible.map(renderTool)}
      {overflow.length > 0 && (
        <Popover open={moreOpen} onOpenChange={setMoreOpen}>
          <PopoverTrigger
            className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'shrink-0' })}
            aria-label="更多工具"
            onMouseDownCapture={event => event.preventDefault()}
          >
            <Ellipsis />
          </PopoverTrigger>
          <PopoverContent side="bottom" align="center" className="w-auto p-2">
            <div className="flex gap-1.5">{overflow.map(renderTool)}</div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
};
