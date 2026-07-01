export { Button, type ButtonProps, type ButtonVariant, type ButtonTone, type ButtonSize } from './button';
export { ButtonGroup, type ButtonGroupProps } from './button-group';
export { Tooltip, TooltipPrimitive, type TooltipProps, type TooltipPlacement } from './tooltip';
export { Popover, PopoverPrimitive, type PopoverProps, type PopoverPlacement, type PopoverTrigger } from './popover';
export { PopoverNestProvider, usePopoverNestLevel } from '../utils/popover-nest';
export {
  Dropdown,
  DropdownPrimitive,
  type DropdownProps,
  type DropdownMenuItem,
  type DropdownPlacement,
} from './dropdown';
export { Slider, SliderPrimitive, type SliderProps, type SliderSize, type SliderMarks } from './slider';
export { InputNumber, InputNumberPrimitive, type InputNumberProps, type InputNumberSize } from './input-number';
export { Switch, SwitchPrimitive, type SwitchProps, type SwitchSize } from './switch';
export { Divider, type DividerProps, type DividerSize, type DividerOrientation } from './divider';
export { Select, SelectPrimitive, type SelectProps, type SelectOption } from './select';
import { Modal as ModalBase, ModalPrimitive, type ModalProps, type ModalWidth } from './modal';
import { confirm, info, type ModalConfirmOptions, type ModalInfoOptions } from './modal-static';

export type ModalComponent = typeof ModalBase & {
  confirm: typeof confirm;
  info: typeof info;
};

export const Modal = Object.assign(ModalBase, { confirm, info }) as ModalComponent;
export { ModalPrimitive, type ModalProps, type ModalWidth, type ModalConfirmOptions, type ModalInfoOptions };
export { Input, InputSearch, type InputProps, type InputSearchProps, type InputSize } from './input';
export { Spin, type SpinProps, type SpinSize } from './spin';
export { Tabs, TabsPrimitive, type TabsProps, type TabsItem } from './tabs';
export { Card, type CardProps } from './card';
export { message } from './message';
export {
  Upload,
  type UploadProps,
  type UploadDraggerProps,
  type UploadFile,
  type UploadChangeParam,
  type UploadRequestOption,
  LIST_IGNORE,
} from './upload';
export {
  ColorPicker,
  Color,
  type ColorPickerProps,
  type ColorValueType,
  type ColorMode,
  type ColorFormat,
  type ColorGenInput,
  type GradientStopInput,
} from './color-picker/color-picker';
