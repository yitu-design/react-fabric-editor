/**
 * Modal 命令式 API —— 兼容 antd Modal.confirm / Modal.info。
 */
import { createRoot, type Root } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { Button } from './button';
import { Modal, type ModalWidth } from './modal';
import { cn } from '../utils/cn';

export type ModalConfirmType = 'confirm' | 'info' | 'success' | 'error' | 'warning';

export interface ModalConfirmOptions {
  title?: ReactNode;
  content?: ReactNode;
  okText?: ReactNode;
  cancelText?: ReactNode;
  width?: ModalWidth;
  type?: ModalConfirmType;
  icon?: ReactNode | null | false;
  onOk?: () => void | Promise<void>;
  onCancel?: () => void;
}

export interface ModalInfoOptions {
  title?: ReactNode;
  content?: ReactNode;
  okText?: ReactNode;
  width?: ModalWidth;
  icon?: ReactNode | null | false;
  onOk?: () => void;
}

const ConfirmSvgIcon = ({ children }: { children: ReactNode }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    {children}
  </svg>
);

const defaultIcons: Record<ModalConfirmType, ReactNode> = {
  confirm: (
    <ConfirmSvgIcon>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </ConfirmSvgIcon>
  ),
  warning: (
    <ConfirmSvgIcon>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </ConfirmSvgIcon>
  ),
  info: (
    <ConfirmSvgIcon>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </ConfirmSvgIcon>
  ),
  success: (
    <ConfirmSvgIcon>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </ConfirmSvgIcon>
  ),
  error: (
    <ConfirmSvgIcon>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </ConfirmSvgIcon>
  ),
};

const staticModalProps = {
  variant: 'confirm' as const,
  footer: null,
  stacked: true,
  trapFocus: false,
  restoreFocus: false,
  preventScroll: false,
};

const ConfirmIcon = ({ type = 'confirm', icon }: { type?: ModalConfirmType; icon?: ReactNode | null | false }) => {
  if (icon === null || icon === false) return null;
  return <span className="ydl-modal__confirm-icon">{icon ?? defaultIcons[type]}</span>;
};

const ConfirmBody = ({
  title,
  content,
  type,
  icon,
  btns,
}: {
  title?: ReactNode;
  content?: ReactNode;
  type?: ModalConfirmType;
  icon?: ReactNode | null | false;
  btns: ReactNode;
}) => {
  const hasContent = content != null && content !== '';
  const hasTitle = title != null && title !== '';
  const showIcon = icon !== null && icon !== false;

  return (
    <div className="ydl-modal__confirm-body-wrapper">
      <div
        className={cn('ydl-modal__confirm-body', hasTitle && 'ydl-modal__confirm-body--has-title', !showIcon && 'ydl-modal__confirm-body--no-icon')}
      >
        <ConfirmIcon type={type} icon={icon} />
        <div className="ydl-modal__confirm-paragraph">
          {hasTitle ? <span className="ydl-modal__confirm-title">{title}</span> : null}
          {hasContent ? <div className="ydl-modal__confirm-content">{content}</div> : null}
        </div>
      </div>
      <div className="ydl-modal__confirm-btns">{btns}</div>
    </div>
  );
};

const ConfirmDialog = ({ options, onClose }: { options: ModalConfirmOptions; onClose: () => void }) => {
  const [loading, setLoading] = useState(false);
  const type = options.type ?? 'confirm';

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
      className={cn('ydl-modal--confirm', `ydl-modal--confirm-${type}`)}
      okText={options.okText ?? '确定'}
      cancelText={options.cancelText ?? '取消'}
      width={options.width ?? 416}
      {...staticModalProps}
      onCancel={() => {
        options.onCancel?.();
        onClose();
      }}
      onOk={handleOk}
    >
      <ConfirmBody
        title={options.title}
        content={options.content}
        type={type}
        icon={options.icon}
        btns={
          <>
            <Button
              variant="outline"
              tone="neutral"
              onClick={() => {
                options.onCancel?.();
                onClose();
              }}
            >
              {options.cancelText ?? '取消'}
            </Button>
            <Button loading={loading} onClick={() => void handleOk()}>
              {options.okText ?? '确定'}
            </Button>
          </>
        }
      />
    </Modal>
  );
};

const InfoDialog = ({ options, onClose }: { options: ModalInfoOptions; onClose: () => void }) => (
  <Modal
    open
    className="ydl-modal--confirm ydl-modal--confirm-info"
    okText={options.okText ?? '知道了'}
    width={options.width ?? 416}
    {...staticModalProps}
    onCancel={onClose}
    onOk={() => {
      options.onOk?.();
      onClose();
    }}
  >
    <ConfirmBody
      title={options.title}
      content={options.content}
      type="info"
      icon={options.icon}
      btns={
        <Button
          onClick={() => {
            options.onOk?.();
            onClose();
          }}
        >
          {options.okText ?? '知道了'}
        </Button>
      }
    />
  </Modal>
);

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

export const confirm = (options: ModalConfirmOptions) => openModal(close => <ConfirmDialog options={options} onClose={close} />);

export const info = (options: ModalInfoOptions) => openModal(close => <InfoDialog options={options} onClose={close} />);
