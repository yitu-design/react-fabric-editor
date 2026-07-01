/**
 * Popover —— 简单 API 包装 Ark UI Popover 状态机。
 *
 * 用法（兼容 antd 风格）：
 *   <Popover content={<Panel />} placement="bottom-start">
 *     <Button>设置</Button>
 *   </Popover>
 *
 * 高级场景使用底层 namespace（PopoverPrimitive）。
 */
import { Popover as ArkPopover } from '@ark-ui/react/popover';
import { Portal } from '@ark-ui/react/portal';
import { type CSSProperties, type ReactElement, type ReactNode, Fragment } from 'react';
import { cn } from '../utils/cn';
import { shouldIgnoreInteractOutside } from '../utils/nested-overlay';
import { PopoverNestProvider, popoverNestZIndex, usePopoverNestLevel } from '../utils/popover-nest';
import './popover.css';

export type PopoverPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export type PopoverTrigger = 'click' | 'hover';

export interface PopoverProps {
  /** 弹层主体内容 */
  content?: ReactNode;
  /** 弹层标题（可选） */
  title?: ReactNode;
  /** 弹层描述（可选） */
  description?: ReactNode;
  /** 出现位置，默认 'bottom' */
  placement?: PopoverPlacement;
  /** 触发方式，默认 'click'（hover 借助内部 openDelay/closeDelay 实现） */
  trigger?: PopoverTrigger;
  /** hover 模式下的开启延迟（ms），默认 100 */
  openDelay?: number;
  /** hover 模式下的关闭延迟（ms），默认 200 */
  closeDelay?: number;
  /** 显示箭头 */
  showArrow?: boolean;
  /** 受控 open */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 默认 open（非受控） */
  defaultOpen?: boolean;
  /** 内容根 className */
  className?: string;
  /** 内容根 style（嵌套场景下由 ColorPicker 等传入更高 z-index） */
  style?: CSSProperties;
  /** 触发器：必须能接收 ref（原生元素或 forwardRef 组件） */
  children: ReactElement;
  /** 禁用 */
  disabled?: boolean;
  /** 点击/聚焦外部时（在默认嵌套浮层忽略逻辑之后触发） */
  onInteractOutside?: (event: Event) => void;
  onPointerDownOutside?: (event: Event) => void;
  onFocusOutside?: (event: Event) => void;
}

const guardInteractOutside =
  (userHandler?: (event: Event) => void) =>
  (event: Event) => {
    if (shouldIgnoreInteractOutside(event)) {
      event.preventDefault();
      return;
    }
    userHandler?.(event);
  };

export const Popover = ({
  content,
  title,
  description,
  placement = 'bottom',
  trigger = 'click',
  openDelay = 100,
  closeDelay = 200,
  showArrow = true,
  open,
  onOpenChange,
  defaultOpen,
  className,
  style,
  children,
  disabled,
  onInteractOutside,
  onPointerDownOutside,
  onFocusOutside,
}: PopoverProps) => {
  if (disabled || (content == null && title == null && description == null)) {
    return <Fragment>{children}</Fragment>;
  }

  const hoverProps = trigger === 'hover' ? { openDelay, closeDelay } : undefined;
  const nestLevel = usePopoverNestLevel();
  const nestZIndex = popoverNestZIndex(nestLevel);
  const contentStyle: CSSProperties = {
    ...(nestZIndex != null ? { zIndex: nestZIndex } : {}),
    ...style,
  };

  return (
    <ArkPopover.Root
      positioning={{ placement, strategy: 'fixed' }}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange ? d => onOpenChange(d.open) : undefined}
      onInteractOutside={guardInteractOutside(onInteractOutside)}
      onPointerDownOutside={guardInteractOutside(onPointerDownOutside)}
      onFocusOutside={guardInteractOutside(onFocusOutside)}
      {...hoverProps}
    >
      <ArkPopover.Trigger asChild>{children}</ArkPopover.Trigger>
      <Portal>
        <ArkPopover.Positioner>
          <ArkPopover.Content
            className={cn('ydl-popover', className)}
            style={Object.keys(contentStyle).length > 0 ? contentStyle : undefined}
            data-nest-level={nestLevel > 0 ? nestLevel : undefined}
          >
            {showArrow && (
              <ArkPopover.Arrow className="ydl-popover__arrow">
                <ArkPopover.ArrowTip className="ydl-popover__arrow-tip" />
              </ArkPopover.Arrow>
            )}
            {title && <ArkPopover.Title className="ydl-popover__title">{title}</ArkPopover.Title>}
            {description && <ArkPopover.Description className="ydl-popover__description">{description}</ArkPopover.Description>}
            {content != null ? <PopoverNestProvider level={nestLevel + 1}>{content}</PopoverNestProvider> : null}
          </ArkPopover.Content>
        </ArkPopover.Positioner>
      </Portal>
    </ArkPopover.Root>
  );
};

/** 底层 Ark UI namespace 别名，给高级 compound API 用。 */
export { ArkPopover as PopoverPrimitive };
