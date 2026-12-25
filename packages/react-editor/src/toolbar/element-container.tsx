import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEventHandler, type ReactNode, type RefObject } from 'react';
import { Ellipsis } from 'lucide-react';
import { OverflowList } from 'react-overflow-list';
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

const TOOL_CLASS = 'flex shrink-0 items-center empty:hidden';

/** 排在工具栏上的工具。自身宽度变化时（如字体名变长）通知容器重新折叠 */
function VisibleTool({ name, onResize, children }: { name: string; onResize: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let width: number | undefined;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (width !== undefined && width !== next) onResize();
      width = next;
    });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [onResize]);
  return (
    <div ref={ref} data-tool={name} className={TOOL_CLASS}>
      {children}
    </div>
  );
}

function MoreTools({ openRef, onClose, children }: { openRef: RefObject<boolean>; onClose: () => void; children: ReactNode }) {
  // 窗口变宽等情况会直接卸载「更多」，此时不会触发 onOpenChange
  useEffect(() => () => void (openRef.current = false), [openRef]);
  return (
    <Popover
      onOpenChange={open => {
        openRef.current = open;
        if (!open) onClose();
      }}
    >
      <PopoverTrigger
        className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'shrink-0' })}
        aria-label="更多工具"
        onMouseDownCapture={event => event.preventDefault()}
      >
        <Ellipsis />
      </PopoverTrigger>
      <PopoverContent side="bottom" align="center" className="w-auto p-2">
        <div className="flex gap-1.5">{children}</div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * 占满工具栏的剩余宽度，放不下的工具由 OverflowList 收进「更多」。须放在 flex 容器里。
 *
 * OverflowList 在 items 引用变化时会清空折叠结果重新计算，「更多」和其中打开的弹层随之卸载。
 * 因此只有工具名单或工具宽度变化时才更换引用，修改元素属性时沿用旧引用，只更新现有控件。
 */
export const ElementContainer = ({ items, itemRender, onMouseDown }: ElementContainerProps) => {
  const [revision, setRevision] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const moreOpenRef = useRef(false);
  const pendingRef = useRef(false);
  const itemsKey = items.join('\n');
  // eslint-disable-next-line react-hooks/exhaustive-deps -- revision 用于强制重新折叠
  const stableItems = useMemo(() => (itemsKey ? itemsKey.split('\n') : []), [itemsKey, revision]);

  const refold = useCallback(() => {
    // 「更多」打开时推迟到关闭后，避免拆掉正在使用的控件
    pendingRef.current = moreOpenRef.current;
    if (!moreOpenRef.current) setRevision(value => value + 1);
  }, []);
  const handleMoreClose = useCallback(() => {
    if (pendingRef.current) refold();
  }, [refold]);

  // OverflowList 会忽略首次测量前的宽度变化（如挂载后侧栏才展开），这里补一次；之后的变化由它自己处理
  useLayoutEffect(() => {
    const container = containerRef.current!;
    const mountedWidth = container.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      observer.disconnect();
      if (container.getBoundingClientRect().width !== mountedWidth) refold();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [refold]);

  return (
    <div ref={containerRef} className="relative h-[50px] min-w-8 flex-[1_1_0] overflow-hidden" onMouseDown={onMouseDown}>
      {/* 绝对定位使工具的总宽度不参与外层布局，否则会撑宽画布区，永远不触发折叠 */}
      <div className="absolute inset-0 flex items-center">
        <OverflowList
          className="w-full items-center gap-2"
          collapseFrom="end"
          minVisibleItems={0}
          items={stableItems}
          itemRenderer={name => (
            <VisibleTool key={name} name={name} onResize={refold}>
              {itemRender(name)}
            </VisibleTool>
          )}
          overflowRenderer={names => (
            <MoreTools openRef={moreOpenRef} onClose={handleMoreClose}>
              {names.map(name => (
                <div key={name} data-tool={name} className={TOOL_CLASS}>
                  {itemRender(name)}
                </div>
              ))}
            </MoreTools>
          )}
        />
      </div>
    </div>
  );
};
