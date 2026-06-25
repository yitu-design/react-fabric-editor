/**
 * Switch —— 基于 Ark UI Switch 的轻量封装，兼容 antd 常用 API。
 */
import { Switch as ArkSwitch } from '@ark-ui/react/switch';
import { cn } from '../utils/cn';
import './switch.css';

export type SwitchSize = 'sm' | 'md';

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  size?: SwitchSize;
  className?: string;
  onChange?: (checked: boolean) => void;
  /** 阻止 pointer/click 冒泡，避免 Popover/Dropdown 等外层容器吞掉开关点击 */
  stopPropagation?: boolean;
}

export const Switch = ({
  checked,
  defaultChecked,
  disabled,
  size = 'md',
  className,
  onChange,
  stopPropagation = true,
}: SwitchProps) => {
  return (
    <ArkSwitch.Root
      className={cn('ydl-switch', `ydl-switch--${size}`, className)}
      checked={checked}
      defaultChecked={defaultChecked}
      disabled={disabled}
      onCheckedChange={onChange ? details => onChange(details.checked) : undefined}
      onPointerDown={stopPropagation ? e => e.stopPropagation() : undefined}
      onClick={stopPropagation ? e => e.stopPropagation() : undefined}
    >
      <ArkSwitch.Control className="ydl-switch__control">
        <ArkSwitch.Thumb className="ydl-switch__thumb" />
      </ArkSwitch.Control>
      <ArkSwitch.HiddenInput />
    </ArkSwitch.Root>
  );
};

export { ArkSwitch as SwitchPrimitive };
