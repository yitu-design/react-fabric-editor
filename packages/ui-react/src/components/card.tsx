/**
 * Card —— 轻量卡片容器，兼容 antd Card 常用 API。
 */
import { type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import './card.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
  style?: CSSProperties;
  bodyStyle?: CSSProperties;
  /** antd 兼容 */
  styles?: {
    body?: CSSProperties;
  };
  children?: ReactNode;
}

export const Card = ({ className, style, bodyStyle, styles, children, ...rest }: CardProps) => {
  const resolvedBodyStyle = styles?.body ?? bodyStyle;

  return (
    <div className={cn('ydl-card', className)} style={style} {...rest}>
      <div className="ydl-card__body" style={resolvedBodyStyle}>
        {children}
      </div>
    </div>
  );
};
