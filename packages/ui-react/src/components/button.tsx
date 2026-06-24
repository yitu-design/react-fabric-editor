/**
 * Button —— 主题驱动的按钮组件。
 *
 * 设计沿用 HeroUI / Park UI 的 variant × tone 二维分类法：
 *   - variant: solid / outline / ghost / subtle / link
 *   - tone:    primary / neutral / danger
 *
 * 主色随 @ydesign/ui-tokens 的当前 preset 自动变化（CSS variables），
 * 不需要 React re-render。
 */
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import './button.css';

export type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'subtle' | 'link';
export type ButtonTone = 'primary' | 'neutral' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 视觉变体。默认 'solid'。 */
  variant?: ButtonVariant;
  /** 色调。默认 'primary'。 */
  tone?: ButtonTone;
  /** 尺寸。默认 'md'（32px）。 */
  size?: ButtonSize;
  /** 加载中：显示 spinner、禁用交互。 */
  loading?: boolean;
  /** 撑满父容器宽度。 */
  block?: boolean;
  /** 仅渲染一个图标（自动按正方形渲染，用于 toolbar icon button）。 */
  iconOnly?: boolean;
  /** 标签前图标 */
  iconLeft?: ReactNode;
  /** 标签后图标 */
  iconRight?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'solid',
    tone = 'primary',
    size = 'md',
    loading = false,
    block = false,
    iconOnly = false,
    iconLeft,
    iconRight,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref
) {
  const cls = cn(
    'ydl-button',
    `ydl-button--${variant}`,
    `ydl-button--${tone}`,
    `ydl-button--${size}`,
    block && 'ydl-button--block',
    iconOnly && 'ydl-button--icon-only',
    className
  );

  /**
   * iconOnly 模式：children 直接作为图标渲染（不再包 .ydl-button__label）。
   * 普通模式：iconLeft / children(label) / iconRight 三段。
   * loading：用 spinner 占位 iconLeft 位置。
   */
  const renderContent = () => {
    if (iconOnly) {
      if (loading) return <span className="ydl-button__spinner" aria-hidden="true" />;
      return iconLeft ?? children ?? iconRight;
    }
    return (
      <>
        {loading ? <span className="ydl-button__spinner" aria-hidden="true" /> : iconLeft}
        {children != null && children !== '' && <span className="ydl-button__label">{children}</span>}
        {!loading && iconRight}
      </>
    );
  };

  return (
    <button
      ref={ref}
      type={type}
      className={cls}
      disabled={disabled || loading}
      data-loading={loading || undefined}
      {...rest}
    >
      {renderContent()}
    </button>
  );
});
