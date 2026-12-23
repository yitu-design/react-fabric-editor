import { StoreType } from '../model/store';
import { ColorPicker, type ColorGenInput } from '@/components/ui/color-picker';
import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { CirclePlus } from 'lucide-react';
import { extendToolbar, ElementContainer } from './element-container';
import { ChangeEvent, useEffect, useState, useRef, useMemo } from 'react';
import { cssGradient2FabricGradient } from '@ydesign/core/legacy';
import { localFileToURL } from '@/utils/file';
import { convertFillToPickerValue } from '@/utils';
import { observer } from 'mobx-react-lite';
import { cn } from '@/lib/utils';

import { translate } from '@/utils/l10n';

type Color = ColorGenInput;

const uploadFunc = async (e: File) => localFileToURL(e);

// 获取 fill 的唯一 key，用于比较是否真正变化
const getFillKey = (fill: any): string => {
  if (!fill) return '';
  if (typeof fill === 'string') return fill;
  if (fill.colorStops) return JSON.stringify(fill.colorStops);
  return JSON.stringify(fill);
};

// 背景选择器
export const BackgroundPicker = observer(({ store }: { store: StoreType }) => {
  // 以 store.backgroundColor 作为数据源，实现多处组件状态共享
  const storeColor = store.backgroundColor;

  // 本地状态：存储 antd Color 对象或转换后的值
  const [localColor, setLocalColor] = useState<Color>(() => convertFillToPickerValue(storeColor));
  // 追踪是否正在编辑
  const isEditingRef = useRef(false);
  // 追踪上一次的 store backgroundColor key
  const prevFillKeyRef = useRef<string>(getFillKey(storeColor));

  // 当 store.backgroundColor 变化且不在编辑中时，同步到本地状态
  const currentFillKey = getFillKey(storeColor);
  if (currentFillKey !== prevFillKeyRef.current && !isEditingRef.current) {
    prevFillKeyRef.current = currentFillKey;
    setLocalColor(convertFillToPickerValue(storeColor));
  }

  // 缓存 value，避免每次渲染生成新对象
  const pickerValue = useMemo(() => localColor, [getFillKey(localColor)]);

  return (
    <Tooltip>
      <TooltipTrigger delay={0} render={<div className="h-8" />}>
        <ColorPicker
          value={pickerValue}
          mode={['single', 'gradient']}
          onOpenChange={open => {
            isEditingRef.current = open;
            if (!open) {
              prevFillKeyRef.current = getFillKey(storeColor);
            }
          }}
          onChange={color => {
            setLocalColor(color);
          }}
          onChangeComplete={color => {
            const backgroundColor = color.toCssString();
            if (backgroundColor.includes('gradient')) {
              const gradient = cssGradient2FabricGradient(backgroundColor);
              store.setBackgroundColor(gradient);
            } else {
              store.setBackgroundColor(backgroundColor);
            }
          }}
        />
      </TooltipTrigger>
      <TooltipContent side="bottom">{translate('toolbar.backgroundColor')}</TooltipContent>
    </Tooltip>
  );
});

// 添加图片
const AddImage = observer(({ store }: { store: StoreType }) => {
  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const { target } = e;
    if (!target.files || target.files.length === 0) return;

    const toastId = toast.loading('图片上传中...');
    try {
      for (const file of target.files) {
        const url = (await uploadFunc(file)) as string;
        const options = {
          type: 'image',
          src: url,
        };
        store.editor?.objectsHandler.add(options);
      }
      toast.success('图片上传成功', { id: toastId });
    } catch {
      toast.error('图片上传失败', { id: toastId });
    } finally {
      target.value = '';
    }
  };
  return (
    <div>
      <label htmlFor="input-file">
        <Button
          variant="ghost"
          className="px-2"
          aria-label={translate('toolbar.addImage')}
          onClick={() => {
            (document.querySelector('#input-file') as HTMLInputElement)?.click();
          }}
        >
          <CirclePlus size={16} />
          {translate('toolbar.addImage')}
        </Button>
        <input type="file" id="input-file" style={{ display: 'none' }} onChange={handleFileInput} multiple accept="image/*" />
      </label>
    </div>
  );
});

const TEXT_PRESETS = [
  {
    labelKey: 'sidePanel.createHeader',
    textKey: 'sidePanel.headerText',
    fontSize: 76,
    menuStyle: { fontSize: '25px', fontFamily: 'Roboto' },
  },
  {
    labelKey: 'sidePanel.createSubHeader',
    textKey: 'sidePanel.subHeaderText',
    fontSize: 44,
    menuStyle: { fontSize: '18px', fontFamily: 'Roboto' },
  },
  {
    labelKey: 'sidePanel.createBody',
    textKey: 'sidePanel.bodyText',
    fontSize: 30,
    menuStyle: { fontSize: '14px', fontFamily: 'Roboto' },
  },
] as const;

// 添加文字
const AddText = observer(({ store }: { store: StoreType }) => {
  useEffect(() => {
    store.loadFont('Roboto');
  }, [store]);

  const addText = (options: { text: string; fontSize: number; fontFamily: string; width?: number; left?: number; top?: number }) => {
    const size = (store.width + store.height) / 2160;
    const minSide = Math.min(store.width, store.height);
    const scaledFontSize = Math.min(options.fontSize * size, minSide / 3);
    const textWidth = options.width || store.width / 2;
    const x = options.left ?? store.width / 2 - textWidth / 2;
    const y = options.top ?? store.height / 2 - scaledFontSize / 2;

    store.addElement(
      Object.assign(Object.assign({ type: 'textbox', fontFamily: 'Roboto' }, options), {
        left: x,
        top: y,
        width: textWidth,
        fontSize: scaledFontSize,
        splitByGrapheme: true,
      })
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({
            variant: 'ghost',
            className: 'gap-1.5 px-2',
          })
        )}
        aria-label={translate('toolbar.addText')}
      >
        <CirclePlus size={16} />
        {translate('toolbar.addText')}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        <DropdownMenuGroup>
          {TEXT_PRESETS.map(preset => (
            <DropdownMenuItem
              key={preset.labelKey}
              className="py-2.5"
              style={preset.menuStyle}
              onClick={() =>
                addText({
                  text: translate(preset.textKey),
                  fontSize: preset.fontSize,
                  fontFamily: 'Roboto',
                })
              }
            >
              {translate(preset.labelKey)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});

const PROPS_MAP: { [key: string]: any } = {
  DefaultBackgroundPicker: BackgroundPicker,
  DefaultAddImage: AddImage,
  DefaultAddText: AddText,
};
type PageProps = {
  store: StoreType;
  components?: any;
};
export const DefaultToolbar = ({ store, components }: PageProps) => {
  const keys = ['DefaultBackgroundPicker', 'DefaultAddImage', 'DefaultAddText'];
  const currentToolbar = extendToolbar({ type: 'default', usedItems: keys, components: components });
  return (
    <ElementContainer
      items={currentToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return RenderComponent && <RenderComponent store={store} key={r} />;
      }}
    />
  );
};

export default DefaultToolbar;
