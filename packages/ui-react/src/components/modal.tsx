/**
 * Modal —— 基于 Ark UI Dialog 的轻量封装，兼容 antd Modal 常用 API。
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
  /** antd 兼容 */
  styles?: { body?: CSSProperties };
}

const toCssWidth = (width: ModalWidth): CSSProperties & Record<string, string | number | undefined> => {
  if (typeof width === 'number') {
    return { maxWidth: width, width: 'calc(100vw - 32px)' };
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
}: ModalProps) => {
  const bodyStyles = bodyStyle ?? styles?.body;
  const widthStyle = width != null ? toCssWidth(width) : undefined;
  const isResponsiveWidth = width != null && typeof width === 'object';

  return (
    <ArkDialog.Root
      open={open}
      onOpenChange={details => {
        if (!details.open) onCancel?.();
      }}
    >
      <Portal>
        <ArkDialog.Backdrop className="ydl-modal__backdrop" />
        <ArkDialog.Positioner className="ydl-modal__positioner">
          <ArkDialog.Content
            className={cn('ydl-modal', isResponsiveWidth && 'ydl-modal--responsive', className)}
            style={widthStyle}
          >
            {title != null && title !== '' && (
              <ArkDialog.Title className="ydl-modal__title">{title}</ArkDialog.Title>
            )}
            <div className="ydl-modal__body" style={bodyStyles}>
              {children}
            </div>
            {footer !== null && (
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
            )}
          </ArkDialog.Content>
        </ArkDialog.Positioner>
      </Portal>
    </ArkDialog.Root>
  );
};

export { ArkDialog as ModalPrimitive };
