import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import './button-group.css';

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export const ButtonGroup = ({ className, children, ...rest }: ButtonGroupProps) => {
  return (
    <div className={cn('ydl-button-group', className)} role="group" {...rest}>
      {children}
    </div>
  );
};
