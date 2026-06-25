/**
 * Modal 命令式 API —— 兼容 antd Modal.confirm / Modal.info。
 */
import { createRoot, type Root } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { Button } from './button';
import { Modal, type ModalWidth } from './modal';
import { cn } from '../utils/cn';

export interface ModalConfirmOptions {
  title?: ReactNode;
  content?: ReactNode;
  okText?: ReactNode;
  cancelText?: ReactNode;
  width?: ModalWidth;
  onOk?: () => void | Promise<void>;
  onCancel?: () => void;
}

export interface ModalInfoOptions {
  title?: ReactNode;
  content?: ReactNode;
  okText?: ReactNode;
  width?: ModalWidth;
  onOk?: () => void;
}

const staticModalProps = {
  variant: 'confirm' as const,
  stacked: true,
  trapFocus: false,
  restoreFocus: false,
  preventScroll: false,
};

const ConfirmBody = ({ title, content }: { title?: ReactNode; content?: ReactNode }) => {
  const hasContent = content != null && content !== '';
  const hasTitle = title != null && title !== '';

  return (
    <>
      {hasTitle ? <div className="ydl-modal__confirm-title">{title}</div> : null}
      {hasContent ? <div className="ydl-modal__confirm-content">{content}</div> : null}
    </>
  );
};

const ConfirmDialog = ({
  options,
  onClose,
}: {
  options: ModalConfirmOptions;
  onClose: () => void;
}) => {
  const [loading, setLoading] = useState(false);
  const hasContent = options.content != null && options.content !== '';

  const handleOk = async () => {
    try {
      const result = options.onOk?.();
      if (result instanceof Promise) {
        setLoading(true);
        await result;
      }
      onClose();
    } catch {
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      role="alertdialog"
      className={cn('ydl-modal--confirm', hasContent && 'ydl-modal--has-content')}
      okText={options.okText ?? '确定'}
      cancelText={options.cancelText ?? '取消'}
      width={options.width ?? 416}
      {...staticModalProps}
      onCancel={() => {
        options.onCancel?.();
        onClose();
      }}
      onOk={handleOk}
      footer={
        <>
          <Button variant="outline" tone="neutral" onClick={() => { options.onCancel?.(); onClose(); }}>
            {options.cancelText ?? '取消'}
          </Button>
          <Button loading={loading} onClick={() => void handleOk()}>
            {options.okText ?? '确定'}
          </Button>
        </>
      }
    >
      <ConfirmBody title={options.title} content={options.content} />
    </Modal>
  );
};

const InfoDialog = ({ options, onClose }: { options: ModalInfoOptions; onClose: () => void }) => {
  const hasContent = options.content != null && options.content !== '';

  return (
    <Modal
      open
      className={cn('ydl-modal--confirm', hasContent && 'ydl-modal--has-content')}
      okText={options.okText ?? '知道了'}
      width={options.width ?? 416}
      {...staticModalProps}
      onCancel={onClose}
      onOk={() => {
        options.onOk?.();
        onClose();
      }}
      footer={
        <Button
          onClick={() => {
            options.onOk?.();
            onClose();
          }}
        >
          {options.okText ?? '知道了'}
        </Button>
      }
    >
      <ConfirmBody title={options.title} content={options.content} />
    </Modal>
  );
};

let modalRoot: Root | null = null;
let modalContainer: HTMLDivElement | null = null;

const destroyModalHost = () => {
  modalRoot?.unmount();
  modalRoot = null;
  modalContainer?.remove();
  modalContainer = null;
};

const openModal = (render: (close: () => void) => ReactNode) => {
  destroyModalHost();
  modalContainer = document.createElement('div');
  document.body.appendChild(modalContainer);
  modalRoot = createRoot(modalContainer);
  const close = () => destroyModalHost();
  modalRoot.render(render(close));
  return close;
};

export const confirm = (options: ModalConfirmOptions) =>
  openModal(close => <ConfirmDialog options={options} onClose={close} />);

export const info = (options: ModalInfoOptions) =>
  openModal(close => <InfoDialog options={options} onClose={close} />);
