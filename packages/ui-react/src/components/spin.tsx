/**
 * Spin —— 加载指示器，兼容 antd Spin 常用 API。
 */
import { type CSSProperties, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import './spin.css';

export type SpinSize = 'sm' | 'md' | 'lg';

export interface SpinProps {
  size?: SpinSize;
  tip?: ReactNode;
  spinning?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const sizeMap: Record<SpinSize, SpinSize> = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
};

export const Spin = ({ size = 'md', tip, spinning = true, className, style, children }: SpinProps) => {
  if (children != null) {
    return (
      <div className={cn('ydl-spin--block', className)} style={style}>
        {spinning ? (
          <div className={cn('ydl-spin', `ydl-spin--${sizeMap[size]}`)}>
            <span className="ydl-spin__indicator" aria-hidden="true" />
            {tip ? <span className="ydl-spin__tip">{tip}</span> : null}
          </div>
        ) : (
          children
        )}
      </div>
    );
  }

  if (!spinning) return null;

  return (
    <div className={cn('ydl-spin', `ydl-spin--${sizeMap[size]}`, className)} style={style} role="status" aria-live="polite">
      <span className="ydl-spin__indicator" aria-hidden="true" />
      {tip ? <span className="ydl-spin__tip">{tip}</span> : null}
    </div>
  );
};
