/**
 * Input —— 轻量文本输入，兼容 antd Input 常用 API。
 */
import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FocusEvent,
  type ForwardedRef,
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
  /** 允许一键清空。为 true 时，输入框有内容时展示清除按钮。 */
  allowClear?: boolean;
  /** 点击清除按钮后的回调。 */
  onClear?: () => void;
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

const ClearIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
  </svg>
);

/**
 * 统一处理「可清除输入框」逻辑，兼容受控 / 非受控两种模式。
 * - 通过原生 value setter + dispatch input 事件触发 React 的 onChange，
 *   保证受控组件父级 state 能被正确重置。
 */
function useClearable(
  allowClear: boolean | undefined,
  {
    value,
    defaultValue,
    disabled,
    onChange,
    onClear,
    forwardedRef,
  }: {
    value?: InputProps['value'];
    defaultValue?: InputProps['defaultValue'];
    disabled?: boolean;
    onChange?: InputProps['onChange'];
    onClear?: () => void;
    forwardedRef: ForwardedRef<HTMLInputElement>;
  }
) {
  const innerRef = useRef<HTMLInputElement | null>(null);
  const isControlled = value !== undefined;

  const [uncontrolledHasValue, setUncontrolledHasValue] = useState(() => defaultValue != null && defaultValue !== '');

  const setRef = useCallback(
    (node: HTMLInputElement | null) => {
      innerRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef]
  );

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) setUncontrolledHasValue(event.target.value !== '');
      onChange?.(event);
    },
    [isControlled, onChange]
  );

  const clear = useCallback(() => {
    const input = innerRef.current;
    if (!input) return;
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    nativeSetter?.call(input, '');
    // 派发原生 input 事件，让 React 以真实事件触发 onChange（受控组件也能被重置）。
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (!isControlled) setUncontrolledHasValue(false);
    input.focus();
    onClear?.();
  }, [isControlled, onClear]);

  const hasValue = isControlled ? value != null && value !== '' : uncontrolledHasValue;
  const showClear = Boolean(allowClear) && hasValue && !disabled;

  return { setRef, handleChange, clear, showClear };
}

const ClearButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    className="ydl-input__clear"
    aria-label="清除"
    // 用 onMouseDown 阻止默认，避免点击时输入框先失焦
    onMouseDown={event => event.preventDefault()}
    onClick={onClick}
  >
    <ClearIcon />
  </button>
);

const InputBase = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', className, style, disabled, allowClear, onClear, onChange, value, defaultValue, ...rest },
  ref
) {
  const { setRef, handleChange, clear, showClear } = useClearable(allowClear, {
    value,
    defaultValue,
    disabled,
    onChange,
    onClear,
    forwardedRef: ref,
  });

  return (
    <div
      className={cn('ydl-input', `ydl-input--${size}`, allowClear && 'ydl-input--clearable', disabled && 'ydl-input--disabled', className)}
      style={style}
    >
      <div className="ydl-input__control">
        <input
          ref={setRef}
          className="ydl-input__field"
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          {...rest}
        />
        {showClear && <ClearButton onClick={clear} />}
      </div>
    </div>
  );
});

export interface InputSearchProps extends InputProps {
  onSearch?: (value: string, event?: KeyboardEvent<HTMLInputElement> | React.MouseEvent<HTMLElement>) => void;
  enterButton?: boolean | ReactNode;
}

export const InputSearch = forwardRef<HTMLInputElement, InputSearchProps>(function InputSearch(
  { onSearch, onKeyDown, onChange, enterButton, className, size = 'md', style, disabled, allowClear, onClear, value, defaultValue, ...rest },
  ref
) {
  const { setRef, handleChange, clear, showClear } = useClearable(allowClear, {
    value,
    defaultValue,
    disabled,
    onChange,
    onClear,
    forwardedRef: ref,
  });

  const triggerSearch = (searchValue: string, event?: KeyboardEvent<HTMLInputElement> | React.MouseEvent<HTMLElement>) => {
    onSearch?.(searchValue, event);
  };

  return (
    <div
      className={cn(
        'ydl-input',
        'ydl-input--search',
        `ydl-input--${size}`,
        allowClear && 'ydl-input--clearable',
        disabled && 'ydl-input--disabled',
        className
      )}
      style={style}
    >
      <div className="ydl-input__control">
        <input
          ref={setRef}
          className="ydl-input__field"
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          onKeyDown={event => {
            onKeyDown?.(event);
            if (event.key === 'Enter') {
              triggerSearch(event.currentTarget.value, event);
            }
          }}
          {...rest}
        />
        {showClear && <ClearButton onClick={clear} />}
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
