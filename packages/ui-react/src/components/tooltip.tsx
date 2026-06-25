/**
 * Tooltip —— 简单 API 包装 Ark UI Tooltip 状态机。
 *
 * 用法（兼容 antd 风格，方便替换）：
 *   <Tooltip title="删除"><button>...</button></Tooltip>
 *
 * 与 Dropdown 嵌套时，Menu.Trigger / Tooltip.Trigger 都要求 asChild 直接落到
 * 单一 DOM 节点。不要把 Tooltip 放在 Dropdown 的直接 child 位置（中间层是
 * 复合组件，ref/事件链会断）。推荐：
 *   <Dropdown><span style={{ display: 'inline-flex' }}><Tooltip><Button /></Tooltip></span></Dropdown>
 *
 * 高级场景可使用底层 namespace：
 *   import { TooltipPrimitive } from '@ydesign/ui-react';
 */
import { Tooltip as ArkTooltip } from '@ark-ui/react/tooltip';
import { type ReactElement, type ReactNode, Fragment } from 'react';
import { cn } from '../utils/cn';
import './tooltip.css';

export type TooltipPlacement =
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

export interface TooltipProps {
  /** 提示内容；为空 / undefined / disabled 时不渲染 tooltip，仅返回 children */
  title?: ReactNode;
  /** 出现位置，默认 'top' */
  placement?: TooltipPlacement;
  /** 出现延迟（ms），默认 300 */
  openDelay?: number;
  /** 关闭延迟（ms），默认 0 */
  closeDelay?: number;
  /** 禁用 tooltip */
  disabled?: boolean;
  /** 显示箭头，默认 true */
  showArrow?: boolean;
  /** 受控 open 状态 */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 内容样式 */
  className?: string;
  /** 唯一 trigger 元素：必须能接收 ref（即原生元素或 forwardRef 组件） */
  children: ReactElement;
}

export const Tooltip = ({
  title,
  placement = 'top',
  openDelay = 300,
  closeDelay = 0,
  disabled,
  showArrow = true,
  open,
  onOpenChange,
  className,
  children,
}: TooltipProps) => {
  if (disabled || title == null || title === '' || title === false) {
    return <Fragment>{children}</Fragment>;
  }

  return (
    <ArkTooltip.Root
      openDelay={openDelay}
      closeDelay={closeDelay}
      positioning={{ placement }}
      open={open}
      onOpenChange={onOpenChange ? d => onOpenChange(d.open) : undefined}
    >
      <ArkTooltip.Trigger asChild>{children}</ArkTooltip.Trigger>
      <ArkTooltip.Positioner>
        <ArkTooltip.Content className={cn('ydl-tooltip', className)}>
          {showArrow && (
            <ArkTooltip.Arrow className="ydl-tooltip__arrow">
              <ArkTooltip.ArrowTip className="ydl-tooltip__arrow-tip" />
            </ArkTooltip.Arrow>
          )}
          {title}
        </ArkTooltip.Content>
      </ArkTooltip.Positioner>
    </ArkTooltip.Root>
  );
};

/** 底层 Ark UI namespace 的别名导出，给需要 compound API 的高级场景用。 */
export { ArkTooltip as TooltipPrimitive };
