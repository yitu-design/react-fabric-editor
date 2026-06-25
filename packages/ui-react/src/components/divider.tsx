import { type ReactNode } from 'react';
import { cn } from '../utils/cn';
import './divider.css';

export type DividerSize = 'sm' | 'md';

export interface DividerProps {
  children?: ReactNode;
  size?: DividerSize;
  className?: string;
}

export const Divider = ({ children, size = 'md', className }: DividerProps) => {
  if (children == null || children === '') {
    return <hr className={cn('ydl-divider-line', `ydl-divider-line--${size}`, className)} />;
  }

  return <div className={cn('ydl-divider', `ydl-divider--${size}`, className)}>{children}</div>;
};
