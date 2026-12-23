// 图片
// 文字
// 形状
// 他们会共用这个组件

import { ColorPicker } from '@/components/ui/color-picker';
import { observer } from 'mobx-react-lite';
import { Sparkles } from 'lucide-react';
import type { StoreType } from '../model/store';
import type { FabricObject, Textbox, FabricImage } from '@ydesign/core/legacy';
// import { isVectorShape } from '../utils';
import { useEffect, useState } from 'react';

import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';

const p = (e: number, t: number, n: number) => Math.max(t, Math.min(n, e));
const getSliderValue = (value: number | readonly number[]) => (Array.isArray(value) ? value[0] : value);

const NumericInput = ({
  value,
  min,
  max,
  step,
  label,
  onValueChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  label: string;
  onValueChange: (value: number) => void;
}) => (
  <Input
    type="number"
    className="w-16 text-right tabular-nums"
    value={value}
    min={min}
    max={max}
    step={step}
    aria-label={label}
    onChange={event => {
      const nextValue = event.currentTarget.valueAsNumber;
      if (!Number.isNaN(nextValue)) {
        onValueChange(p(nextValue, min, max));
      }
    }}
  />
);
type FilterProps = {
  label?: string;
  enabled?: boolean;
  visible?: boolean;
  onEnabledChange: (enabled: boolean) => void;
  numberValue?: number;
  onNumberValueChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
};
const ImageFilters = ({ label, enabled, visible = true, onEnabledChange, numberValue, min, max, onNumberValueChange, step }: FilterProps) => {
  return visible ? (
    <div className="space-y-2 px-1.5 py-2">
      <div className="flex w-full items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <Switch checked={!!enabled} aria-label={label} onCheckedChange={onEnabledChange} />
      </div>
      {enabled ? (
        <div className="flex w-full items-center gap-2.5">
          <Slider
            className="flex-1"
            value={numberValue ?? min}
            aria-label={label}
            onValueChange={value => onNumberValueChange(getSliderValue(value))}
            min={min}
            max={max}
            step={step}
          />
          <NumericInput value={numberValue ?? min} min={min} max={max} step={step} label={label || ''} onValueChange={onNumberValueChange} />
        </div>
      ) : null}
    </div>
  ) : null;
};

export const FiltersPicker = observer(
  ({ element, store, elements }: { elements?: Array<FabricObject>; element?: FabricObject; store: StoreType }) => {
    const b = elements || [element];
    // console.log('b ->', b);
    const currentElement = b[0];
    // console.log('currentElement ->', currentElement);
    const editor = store.editor;
    const isText = currentElement?.type === 'textbox';
    const isImage = currentElement?.type === 'image';
    // const isShape = isVectorShape(currentElement);
    // const isImageOrShape = isImage || isShape;
    // console.log('isImageOrShape ---> ', isImageOrShape);

    // 有参数滤镜
    const blurFilter: any = editor?.imageFiltersHandler.getFilter('blur');
    const brightnessFilter: any = editor?.imageFiltersHandler.getFilter('brightness');
    const contrastFilter: any = editor?.imageFiltersHandler.getFilter('contrast');
    const saturationFilter: any = editor?.imageFiltersHandler.getFilter('saturation');
    const vibranceFilter: any = editor?.imageFiltersHandler.getFilter('vibrance');
    const hueRotationFilter: any = editor?.imageFiltersHandler.getFilter('hueRotation');
    const noiseFilter: any = editor?.imageFiltersHandler.getFilter('noise');
    const pixelateFilter: any = editor?.imageFiltersHandler.getFilter('pixelate');

    const [blurEnabled, setBlurEnabled] = useState(!!blurFilter);
    const [blurValue, setBlurValue] = useState(blurFilter?.blur || 0.5);
    const [brightnessEnabled, setBrightnessEnabled] = useState(!!brightnessFilter);
    const [brightnessValue, setBrightnessValue] = useState(brightnessFilter?.brightness || 0.05);
    const [contrastEnabled, setContrastEnabled] = useState(!!contrastFilter);
    const [contrastValue, setContrastValue] = useState(contrastFilter?.contrast || 0.25);
    const [saturationEnabled, setSaturationEnabled] = useState(!!saturationFilter);
    const [saturationValue, setSaturationValue] = useState(saturationFilter?.saturation || 1);
    const [vibranceEnabled, setVibranceEnabled] = useState(!!vibranceFilter);
    const [vibranceValue, setVibranceValue] = useState(vibranceFilter?.vibrance || 1);
    const [hueRotationEnabled, setHueRotationEnabled] = useState(!!hueRotationFilter);
    const [hueRotationValue, setHueRotationValue] = useState(hueRotationFilter?.rotation || -0.5);
    const [noiseEnabled, setNoiseEnabled] = useState(!!noiseFilter);
    const [noiseValue, setNoiseValue] = useState(noiseFilter?.noise || 30);
    const [pixelateEnabled, setPixelateEnabled] = useState(!!pixelateFilter);
    const [pixelateValue, setPixelateValue] = useState(pixelateFilter?.blocksize || 30);

    // 图片轮廓描边状态（从 __strokeOptions 读取）
    const imgStrokeOpts = (currentElement as any)?.__strokeOptions;
    const [imgStrokeEnabled, setImgStrokeEnabled] = useState(!!imgStrokeOpts?.enabled);
    const [imgStrokeColor, setImgStrokeColor] = useState(imgStrokeOpts?.color || 'rgba(0, 0, 0, 1)');
    const [imgStrokeWidth, setImgStrokeWidth] = useState(imgStrokeOpts?.width || 6);

    const [stroke, setStroke] = useState(currentElement?.stroke);
    const [strokeWidth, setStrokeWidth] = useState(currentElement?.strokeWidth);
    const [shadowOptions, setShadowOptions] = useState({
      enabled: !!currentElement?.shadow, // 这是一个虚拟的属性，UI层使用，fabric不需要的属性
      offsetX: currentElement?.shadow?.offsetX || 15,
      offsetY: currentElement?.shadow?.offsetY || 15,
      blur: currentElement?.shadow?.blur || 25,
      color: currentElement?.shadow?.color || 'rgba(0,0,0,0.45)',
      affectStroke: false,
      nonScaling: false,
      type: 'shadow',
    });

    useEffect(() => {
      // TODO：需要重制状态
      setStroke(currentElement?.stroke);
      setStrokeWidth(currentElement?.strokeWidth);
      setShadowOptions({
        enabled: !!currentElement?.shadow,
        offsetX: currentElement?.shadow?.offsetX || 15,
        offsetY: currentElement?.shadow?.offsetY || 15,
        blur: currentElement?.shadow?.blur || 25,
        color: currentElement?.shadow?.color || 'rgba(0,0,0,0.45)',
        affectStroke: false,
        nonScaling: false,
        type: 'shadow',
      });

      setBlurEnabled(!!blurFilter);
      setBlurValue(blurFilter?.blur || 0.5);
      setBrightnessEnabled(!!brightnessFilter);
      setBrightnessValue(brightnessFilter?.brightness || 0.05);
      setContrastEnabled(!!contrastFilter);
      setContrastValue(contrastFilter?.contrast || 0.25);
      setSaturationEnabled(!!saturationFilter);
      setSaturationValue(saturationFilter?.saturation || 1);
      setVibranceEnabled(!!vibranceFilter);
      setVibranceValue(vibranceFilter?.vibrance || 1);
      setHueRotationEnabled(!!hueRotationFilter);
      setHueRotationValue(hueRotationFilter?.rotation || -0.5);
      setNoiseEnabled(!!noiseFilter);
      setNoiseValue(noiseFilter?.noise || 30);
      setPixelateEnabled(!!pixelateFilter);
      setPixelateValue(pixelateFilter?.blocksize || 30);

      // 重置图片描边状态
      const newImgStrokeOpts = (currentElement as any)?.__strokeOptions;
      setImgStrokeEnabled(!!newImgStrokeOpts?.enabled);
      setImgStrokeColor(newImgStrokeOpts?.color || 'rgba(0, 0, 0, 1)');
      setImgStrokeWidth(newImgStrokeOpts?.width || 6);
    }, [currentElement]);

    const set = (options: any) => {
      editor?.objectsHandler.setTextStyle(options);
    };

    const shadowHandleChange = (key: string, value: any) => {
      setShadowOptions({ ...shadowOptions, [key]: value });
      if (editor) {
        editor.objectsHandler.setShadow({ ...shadowOptions, [key]: value });
      }
    };

    return (
      <Popover>
        <PopoverTrigger className={cn(buttonVariants({ variant: 'ghost' }), 'gap-2')} aria-label={translate('toolbar.effects')}>
          <Sparkles size={16} />
          {translate('toolbar.effects')}
        </PopoverTrigger>
        <PopoverContent align="center" className="max-h-[calc(100vh-150px)] w-72 overflow-y-auto p-3">
          <div>
            {/* Blur */}
            <ImageFilters
              label={translate('toolbar.blur')}
              visible={isImage}
              enabled={blurEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'blur', {
                    blur: 0.5,
                  });
                  setBlurEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'blur');
                  setBlurEnabled(false);
                }
              }}
              min={0}
              max={1}
              step={0.1}
              numberValue={blurValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('blur', 'blur', e);
                setBlurValue(e);
              }}
            />
            {/* Brightness */}
            <ImageFilters
              label={translate('toolbar.brightness')}
              visible={isImage}
              enabled={brightnessEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'brightness', {
                    brightness: 0.05,
                  });
                  setBrightnessEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'brightness');
                  setBrightnessEnabled(false);
                }
              }}
              min={-1}
              max={1}
              step={0.01}
              numberValue={brightnessValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('brightness', 'brightness', e);
                setBrightnessValue(e);
              }}
            />
            {/* Contrast */}
            <ImageFilters
              label={translate('toolbar.contrast')}
              visible={isImage}
              enabled={contrastEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'contrast', {
                    contrast: 0.25,
                  });
                  setContrastEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'contrast');
                  setContrastEnabled(false);
                }
              }}
              min={-1}
              max={1}
              step={0.01}
              numberValue={contrastValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('contrast', 'contrast', e);
                setContrastValue(e);
              }}
            />
            {/* Saturation */}
            <ImageFilters
              label={translate('toolbar.saturation')}
              visible={isImage}
              enabled={saturationEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'saturation', {
                    saturation: 1,
                  });
                  setSaturationEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'saturation');
                  setSaturationEnabled(false);
                }
              }}
              min={-1}
              max={1}
              step={0.01}
              numberValue={saturationValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('saturation', 'saturation', e);
                setSaturationValue(e);
              }}
            />
            {/* Vibrance */}
            <ImageFilters
              label={translate('toolbar.vibrance')}
              visible={isImage}
              enabled={vibranceEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'vibrance', {
                    vibrance: 1,
                  });
                  setVibranceEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'vibrance');
                  setVibranceEnabled(false);
                }
              }}
              min={-1}
              max={1}
              step={0.01}
              numberValue={vibranceValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('vibrance', 'vibrance', e);
                setVibranceValue(e);
              }}
            />
            {/* HueRotation */}
            <ImageFilters
              label={translate('toolbar.hueRotation')}
              visible={isImage}
              enabled={hueRotationEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'hueRotation', {
                    rotation: -0.5,
                  });
                  setHueRotationEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'hueRotation');
                  setHueRotationEnabled(false);
                }
              }}
              min={-1}
              max={1}
              step={0.01}
              numberValue={hueRotationValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('hueRotation', 'rotation', e);
                setHueRotationValue(e);
              }}
            />
            {/* Noise */}
            <ImageFilters
              label={translate('toolbar.noise')}
              visible={isImage}
              enabled={noiseEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'noise', {
                    noise: 30,
                  });
                  setNoiseEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'noise');
                  setNoiseEnabled(false);
                }
              }}
              min={0}
              max={1000}
              step={1}
              numberValue={noiseValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('noise', 'noise', e);
                setNoiseValue(e);
              }}
            />
            {/* Pixelate */}
            <ImageFilters
              label={translate('toolbar.pixelate')}
              visible={isImage}
              enabled={pixelateEnabled}
              onEnabledChange={e => {
                const fabricImg = currentElement as FabricImage;
                if (e) {
                  editor?.imageFiltersHandler._createFilter(fabricImg, 'pixelate', {
                    blocksize: 10,
                  });
                  setPixelateEnabled(true);
                } else {
                  editor?.imageFiltersHandler._removeFilter(fabricImg, 'pixelate');
                  setPixelateEnabled(false);
                }
              }}
              min={0.01}
              max={100}
              step={0.01}
              numberValue={pixelateValue}
              onNumberValueChange={e => {
                editor?.imageFiltersHandler._changeAttr('pixelate', 'blocksize', e);
                setPixelateValue(e);
              }}
            />

            {/* 图片轮廓描边 */}
            {isImage && (
              <div className="space-y-2 px-1.5 py-2">
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-medium">{translate('toolbar.imageStroke')}</span>
                  <Switch
                    checked={imgStrokeEnabled}
                    aria-label={translate('toolbar.imageStroke')}
                    onCheckedChange={checked => {
                      const fabricImg = currentElement as FabricImage;
                      if (checked) {
                        editor?.imageStrokeHandler.applyStroke({ color: imgStrokeColor, width: imgStrokeWidth }, fabricImg);
                        setImgStrokeEnabled(true);
                      } else {
                        editor?.imageStrokeHandler.removeStroke(fabricImg);
                        setImgStrokeEnabled(false);
                      }
                    }}
                  />
                </div>
                {imgStrokeEnabled && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <ColorPicker
                        placement="top-start"
                        value={imgStrokeColor}
                        onChange={color => {
                          const colors = color.toHexString();
                          const fabricImg = currentElement as FabricImage;
                          editor?.imageStrokeHandler.updateStrokeColor(colors, fabricImg);
                          setImgStrokeColor(colors);
                        }}
                      />
                      <NumericInput
                        value={imgStrokeWidth}
                        min={1}
                        max={50}
                        label={translate('toolbar.imageStroke')}
                        onValueChange={value => {
                          const fabricImg = currentElement as FabricImage;
                          editor?.imageStrokeHandler.updateStrokeWidth(value, fabricImg);
                          setImgStrokeWidth(value);
                        }}
                      />
                    </div>
                    <Slider
                      value={imgStrokeWidth}
                      aria-label={translate('toolbar.imageStroke')}
                      onValueChange={value => {
                        const nextValue = getSliderValue(value);
                        const fabricImg = currentElement as FabricImage;
                        editor?.imageStrokeHandler.updateStrokeWidth(nextValue, fabricImg);
                        setImgStrokeWidth(nextValue);
                      }}
                      min={1}
                      max={50}
                      step={1}
                    />
                  </div>
                )}
              </div>
            )}

            {/* 文字描边 */}
            {isText && (
              <div className="space-y-2 px-1.5 py-2">
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-medium">{translate('toolbar.textStroke')}</span>
                  <Switch
                    checked={!!strokeWidth}
                    aria-label={translate('toolbar.textStroke')}
                    onCheckedChange={checked => {
                      set({ strokeWidth: checked ? 10 : 0, stroke: checked ? 'red' : null });
                      setStrokeWidth(checked ? 10 : 0);
                      setStroke(checked ? 'red' : null);
                    }}
                  />
                </div>
                {!!strokeWidth && (
                  <div className="flex items-center justify-between">
                    <ColorPicker
                      placement="top-start"
                      value={stroke as string}
                      onChange={color => {
                        const colors = color.toCssString();
                        set({ stroke: colors });
                        setStroke(colors);
                      }}
                    />
                    <NumericInput
                      value={strokeWidth || 1}
                      min={1}
                      max={Math.round((currentElement as Textbox).fontSize / 2)}
                      label={translate('toolbar.textStroke')}
                      onValueChange={value => {
                        set({ strokeWidth: value });
                        setStrokeWidth(value);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
            {/* shadow 图片or文字or形状 */}
            <div className="flex w-full items-center justify-between px-1.5 py-2">
              <span className="text-sm font-medium">{translate('toolbar.shadow')}</span>
              <Switch
                checked={!!shadowOptions.enabled}
                aria-label={translate('toolbar.shadow')}
                onCheckedChange={checked => shadowHandleChange('enabled', checked)}
              />
            </div>
            {shadowOptions.enabled && (
              <div className="space-y-4 px-1.5 pb-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{translate('toolbar.blur')}</span>
                    <NumericInput
                      value={shadowOptions.blur}
                      min={0}
                      max={50}
                      label={translate('toolbar.blur')}
                      onValueChange={value => shadowHandleChange('blur', value)}
                    />
                  </div>
                  <Slider
                    value={shadowOptions.blur}
                    min={0}
                    max={50}
                    aria-label={translate('toolbar.blur')}
                    onValueChange={value => shadowHandleChange('blur', getSliderValue(value))}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{translate('toolbar.offsetX')}</span>
                    <NumericInput
                      value={shadowOptions.offsetX}
                      min={-50}
                      max={50}
                      label={translate('toolbar.offsetX')}
                      onValueChange={value => shadowHandleChange('offsetX', value)}
                    />
                  </div>
                  <Slider
                    value={shadowOptions.offsetX}
                    min={-50}
                    max={50}
                    aria-label={translate('toolbar.offsetX')}
                    onValueChange={value => shadowHandleChange('offsetX', getSliderValue(value))}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{translate('toolbar.offsetY')}</span>
                    <NumericInput
                      value={shadowOptions.offsetY}
                      min={-50}
                      max={50}
                      label={translate('toolbar.offsetY')}
                      onValueChange={value => shadowHandleChange('offsetY', value)}
                    />
                  </div>
                  <Slider
                    value={shadowOptions.offsetY}
                    min={-50}
                    max={50}
                    aria-label={translate('toolbar.offsetY')}
                    onValueChange={value => shadowHandleChange('offsetY', getSliderValue(value))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">{translate('toolbar.color')}</span>
                  <ColorPicker
                    placement="top-start"
                    defaultFormat="rgb"
                    value={shadowOptions.color}
                    onChange={e => {
                      shadowHandleChange('color', e.toRgbString());
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    );
  }
);
