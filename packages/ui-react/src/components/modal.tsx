/**
 * Modal —— 基于 Ark UI Dialog，DOM / 样式对齐 antd 6 Modal。
 *
 * @see https://github.com/ant-design/ant-design/tree/master/components/modal
 *
 * 结构（普通）:
 *   .ydl-modal
 *     .ydl-modal__container   ← styles.container
 *       .ydl-modal__close
 *       .ydl-modal__header > .ydl-modal__title
 *       .ydl-modal__body       ← styles.body
 *       .ydl-modal__footer
 *
 * 结构（confirm）:
 *   .ydl-modal--confirm
 *     .ydl-modal__container
 *       .ydl-modal__close
 *       .ydl-modal__body
 *         .ydl-modal__confirm-body-wrapper
 *           .ydl-modal__confirm-body > icon + paragraph
 *           .ydl-modal__confirm-btns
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
  /** 嵌套在其他 Modal 之上时使用 */
  stacked?: boolean;
  trapFocus?: boolean;
  restoreFocus?: boolean;
  preventScroll?: boolean;
  role?: 'dialog' | 'alertdialog';
  /** antd 兼容：body → body，container → 内容容器 */
  styles?: { body?: CSSProperties; container?: CSSProperties; mask?: CSSProperties };
  /** 是否显示右上角关闭按钮；confirm 默认 true */
  closable?: boolean;
  /** default：普通弹窗；confirm：无 header/footer，按钮在 body 内 */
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
  closable,
  variant = 'default',
}: ModalProps) => {
  const bodyStyles = bodyStyle ?? styles?.body;
  const containerStyle = styles?.container;
  const widthStyle = width != null ? toCssWidth(width) : undefined;
  const isResponsiveWidth = width != null && typeof width === 'object';
  const isConfirm = variant === 'confirm';
  const mergedClosable = closable ?? true;
  const showHeader = !isConfirm && title != null && title !== '';
  const showFooter = !isConfirm && footer !== null;
  const showBody = children != null && children !== '';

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
        <ArkDialog.Backdrop
          className={cn('ydl-modal__backdrop', stacked && 'ydl-modal__backdrop--stacked')}
          style={styles?.mask}
        />
        <ArkDialog.Positioner className={cn('ydl-modal__positioner', stacked && 'ydl-modal__positioner--stacked')}>
          <ArkDialog.Content
            className={cn(
              'ydl-modal',
              isResponsiveWidth && 'ydl-modal--responsive',
              isConfirm && 'ydl-modal--confirm',
              className
            )}
            style={widthStyle}
          >
            <div className="ydl-modal__container" style={containerStyle}>
              {mergedClosable ? (
                <ArkDialog.CloseTrigger className="ydl-modal__close" aria-label="关闭">
                  <span className="ydl-modal__close-x" aria-hidden="true">
                    <svg width="1em" height="1em" viewBox="0 0 14 14" focusable="false">
                      <path
                        d="M3 3l8 8M11 3L3 11"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </ArkDialog.CloseTrigger>
              ) : null}
              {showHeader ? (
                <div className="ydl-modal__header">
                  <ArkDialog.Title asChild>
                    <div className="ydl-modal__title">{title}</div>
                  </ArkDialog.Title>
                </div>
              ) : null}
              {showBody ? (
                <div className="ydl-modal__body" style={bodyStyles}>
                  {children}
                </div>
              ) : null}
              {showFooter ? (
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
            </div>
          </ArkDialog.Content>
        </ArkDialog.Positioner>
      </Portal>
    </ArkDialog.Root>
  );
};

export { ArkDialog as ModalPrimitive };
