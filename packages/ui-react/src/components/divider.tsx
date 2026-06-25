import { type CSSProperties, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import './divider.css';

export type DividerSize = 'sm' | 'md';
export type DividerOrientation = 'horizontal' | 'vertical';

export interface DividerProps {
  children?: ReactNode;
  size?: DividerSize;
  orientation?: DividerOrientation;
  className?: string;
  style?: CSSProperties;
}

export const Divider = ({ children, size = 'md', orientation = 'horizontal', className, style }: DividerProps) => {
  if (orientation === 'vertical') {
    return (
      <span
        role="separator"
        aria-orientation="vertical"
        className={cn('ydl-divider-vertical', `ydl-divider-vertical--${size}`, className)}
        style={style}
      />
    );
  }

  if (children == null || children === '') {
    return <hr className={cn('ydl-divider-line', `ydl-divider-line--${size}`, className)} style={style} />;
  }

  return (
    <div className={cn('ydl-divider', `ydl-divider--${size}`, className)} style={style}>
      {children}
    </div>
  );
};
