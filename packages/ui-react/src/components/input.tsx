/**
 * Input —— 轻量文本输入，兼容 antd Input 常用 API。
 */
import {
  forwardRef,
  type ChangeEvent,
  type CSSProperties,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '../utils/cn';
import './input.css';

export type InputSize = 'sm' | 'md';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
  size?: InputSize;
  className?: string;
  style?: CSSProperties;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const InputBase = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', className, style, disabled, ...rest },
  ref
) {
  return (
    <div className={cn('ydl-input', `ydl-input--${size}`, disabled && 'ydl-input--disabled', className)} style={style}>
      <div className="ydl-input__control">
        <input ref={ref} className="ydl-input__field" disabled={disabled} {...rest} />
      </div>
    </div>
  );
});

export interface InputSearchProps extends InputProps {
  onSearch?: (value: string, event?: KeyboardEvent<HTMLInputElement> | React.MouseEvent<HTMLSpanElement>) => void;
  enterButton?: boolean | ReactNode;
}

export const InputSearch = forwardRef<HTMLInputElement, InputSearchProps>(function InputSearch(
  { onSearch, onKeyDown, enterButton, className, size = 'md', style, disabled, ...rest },
  ref
) {
  const triggerSearch = (value: string, event?: KeyboardEvent<HTMLInputElement> | React.MouseEvent<HTMLSpanElement>) => {
    onSearch?.(value, event);
  };

  return (
    <div className={cn('ydl-input', 'ydl-input--search', `ydl-input--${size}`, disabled && 'ydl-input--disabled', className)} style={style}>
      <div className="ydl-input__control">
        <input
          ref={ref}
          className="ydl-input__field"
          disabled={disabled}
          onKeyDown={event => {
            onKeyDown?.(event);
            if (event.key === 'Enter') {
              triggerSearch(event.currentTarget.value, event);
            }
          }}
          {...rest}
        />
        {!enterButton && (
          <span className="ydl-input__search-icon" aria-hidden="true">
            <SearchIcon />
          </span>
        )}
      </div>
    </div>
  );
});

export const Input = Object.assign(InputBase, { Search: InputSearch });
