/**
 * message —— 轻量全局提示，兼容 antd message 常用 API。
 */
import { createRoot, type Root } from 'react-dom/client';
import { useSyncExternalStore, type ReactNode } from 'react';
import './message.css';

export type MessageType = 'success' | 'error' | 'warning' | 'info' | 'loading';

const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M2.5 6.2 4.8 8.5 9.5 3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CloseIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M3.2 3.2 8.8 8.8M8.8 3.2 3.2 8.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const WarningIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M6 3.2v3.4M6 8.4h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const InfoIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <circle cx="6" cy="3.4" r="0.9" fill="currentColor" />
    <path d="M6 5.4v3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const MessageIcon = ({ type }: { type: MessageType }) => {
  if (type === 'loading') {
    return <span className="ydl-message__spinner" aria-hidden="true" />;
  }

  const icon =
    type === 'success' ? (
      <CheckIcon />
    ) : type === 'error' ? (
      <CloseIcon />
    ) : type === 'warning' ? (
      <WarningIcon />
    ) : (
      <InfoIcon />
    );

  return (
    <span className={`ydl-message__icon ydl-message__icon--${type}`} aria-hidden="true">
      {icon}
    </span>
  );
};

type MessageItem = {
  id: number;
  type: MessageType;
  content: ReactNode;
  duration: number;
};

let seq = 0;
let items: MessageItem[] = [];
const listeners = new Set<() => void>();

const emit = () => listeners.forEach(l => l());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => items;

const remove = (id: number) => {
  items = items.filter(item => item.id !== id);
  emit();
};

const add = (type: MessageType, content: ReactNode, duration = 3) => {
  const id = ++seq;
  items = [...items, { id, type, content, duration }];
  emit();

  if (duration > 0) {
    window.setTimeout(() => remove(id), duration * 1000);
  }

  return () => remove(id);
};

const MessageHost = () => {
  const list = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return (
    <div className="ydl-message-host" aria-live="polite">
      {list.map(item => (
        <div key={item.id} className={`ydl-message ydl-message--${item.type}`} role="status">
          <MessageIcon type={item.type} />
          <span className="ydl-message__content">{item.content}</span>
        </div>
      ))}
    </div>
  );
};

let hostRoot: Root | null = null;

const ensureHost = () => {
  if (hostRoot) return;
  const container = document.createElement('div');
  container.setAttribute('data-ydl-message-host', '');
  document.body.appendChild(container);
  hostRoot = createRoot(container);
  hostRoot.render(<MessageHost />);
};

const show = (type: MessageType, content: ReactNode, duration?: number) => {
  ensureHost();
  return add(type, content, duration ?? 3);
};

export const message = {
  success: (content: ReactNode, duration?: number) => show('success', content, duration),
  error: (content: ReactNode, duration?: number) => show('error', content, duration),
  warning: (content: ReactNode, duration?: number) => show('warning', content, duration),
  info: (content: ReactNode, duration?: number) => show('info', content, duration),
  loading: (content: ReactNode, duration = 0) => show('loading', content, duration),
  destroy: () => {
    items = [];
    emit();
  },
};
