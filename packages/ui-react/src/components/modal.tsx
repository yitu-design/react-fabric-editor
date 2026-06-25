/**
 * Modal —— 基于 Ark UI Dialog，结构与视觉对齐 antd Modal。
 *
 * - 默认模式：header（标题 + 底部分割线）+ body + footer
 * - 关闭按钮绝对定位在 content 右上角（同 antd .ant-modal-close）
 * - confirm 模式：无 header，标题在 body 内（同 antd Modal.confirm）
 */
import { Dialog as ArkDialog } from '@ark-ui/react/dialog';
import { Portal } from '@ark-ui/react/portal';
import { type CSSProperties, type ReactNode } from 'react';
import { Button } from './button';
import { cn } from '../utils/cn';
import './modal.css';

export type ModalWidth =
  | number
  | string
  | {
      xs?: string;
      sm?: string;
      md?: string;
      lg?: string;
      xl?: string;
      xxl?: string;
    };

export type ModalVariant = 'default' | 'confirm';

export interface ModalProps {
  open: boolean;
  title?: ReactNode;
  children?: ReactNode;
  onOk?: () => void;
  onCancel?: () => void;
  okText?: ReactNode;
  cancelText?: ReactNode;
  width?: ModalWidth;
  footer?: ReactNode | null;
  className?: string;
  bodyStyle?: CSSProperties;
  /** 点击遮罩是否关闭，默认 true */
  maskClosable?: boolean;
  /** 嵌套在其他 Modal 之上时使用，提高 z-index 并避免焦点陷阱冲突 */
  stacked?: boolean;
  /** Ark Dialog：是否锁定焦点，默认 true；静态 confirm 建议 false */
  trapFocus?: boolean;
  restoreFocus?: boolean;
  preventScroll?: boolean;
  role?: 'dialog' | 'alertdialog';
  /** antd 兼容 */
  styles?: { body?: CSSProperties; container?: CSSProperties };
  /** 是否显示右上角关闭按钮，默认 true */
  closable?: boolean;
  /** default：普通弹窗；confirm：无 header，标题放 body（Modal.confirm / Modal.info） */
  variant?: ModalVariant;
}

const toCssWidth = (width: ModalWidth): CSSProperties & Record<string, string | number | undefined> => {
  if (typeof width === 'number') {
    return { width, maxWidth: 'calc(100vw - 32px)' };
  }
  if (typeof width === 'string') {
    return { width, maxWidth: 'calc(100vw - 32px)' };
  }
  return {
    '--ydl-modal-width-xs': width.xs ?? '90%',
    '--ydl-modal-width-sm': width.sm ?? width.xs ?? '80%',
    '--ydl-modal-width-md': width.md ?? width.sm ?? '70%',
    '--ydl-modal-width-lg': width.lg ?? width.md ?? '60%',
    '--ydl-modal-width-xl': width.xl ?? width.lg ?? '50%',
    '--ydl-modal-width-xxl': width.xxl ?? width.xl ?? '40%',
  };
};

export const Modal = ({
  open,
  title,
  children,
  onOk,
  onCancel,
  okText = 'OK',
  cancelText = 'Cancel',
  width,
  footer,
  className,
  bodyStyle,
  styles,
  maskClosable = true,
  stacked = false,
  trapFocus = true,
  restoreFocus = true,
  preventScroll = true,
  role = 'dialog',
  closable = true,
  variant = 'default',
}: ModalProps) => {
  const bodyStyles = bodyStyle ?? styles?.body;
  const containerStyle = styles?.container;
  const widthStyle = width != null ? toCssWidth(width) : undefined;
  const isResponsiveWidth = width != null && typeof width === 'object';
  const isConfirm = variant === 'confirm';
  const showHeader = !isConfirm && title != null && title !== '';

  return (
    <ArkDialog.Root
      open={open}
      role={role}
      modal
      trapFocus={trapFocus}
      restoreFocus={restoreFocus}
      preventScroll={preventScroll}
      closeOnInteractOutside={maskClosable}
      onOpenChange={details => {
        if (!details.open) onCancel?.();
      }}
    >
      <Portal>
        <ArkDialog.Backdrop className={cn('ydl-modal__backdrop', stacked && 'ydl-modal__backdrop--stacked')} />
        <ArkDialog.Positioner className={cn('ydl-modal__positioner', stacked && 'ydl-modal__positioner--stacked')}>
          <ArkDialog.Content
            className={cn('ydl-modal', isResponsiveWidth && 'ydl-modal--responsive', className)}
            style={{ ...widthStyle, ...containerStyle }}
          >
            {closable ? (
              <ArkDialog.CloseTrigger className="ydl-modal__close" aria-label="关闭">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden focusable="false">
                  <path
                    d="M3 3l8 8M11 3L3 11"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </ArkDialog.CloseTrigger>
            ) : null}
            {showHeader ? (
              <div className="ydl-modal__header">
                <ArkDialog.Title asChild>
                  <div className="ydl-modal__title">{title}</div>
                </ArkDialog.Title>
              </div>
            ) : null}
            {children != null && children !== '' ? (
              <div className="ydl-modal__body" style={bodyStyles}>
                {children}
              </div>
            ) : null}
            {footer !== null ? (
              <div className="ydl-modal__footer">
                {footer ?? (
                  <>
                    <Button variant="outline" tone="neutral" onClick={onCancel}>
                      {cancelText}
                    </Button>
                    <Button variant="solid" tone="primary" onClick={onOk}>
                      {okText}
                    </Button>
                  </>
                )}
              </div>
            ) : null}
          </ArkDialog.Content>
        </ArkDialog.Positioner>
      </Portal>
    </ArkDialog.Root>
  );
};

export { ArkDialog as ModalPrimitive };
