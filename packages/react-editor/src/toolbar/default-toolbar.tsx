import type { StoreType } from '../model/store';
import type { Paint } from '@ydesign/core';
import { observer } from 'mobx-react-lite';
import { useActivePageValue, useEditorState } from '../hooks';
import { ColorPicker, type ColorGenInput } from '@/components/ui/color-picker';
import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { CirclePlus } from 'lucide-react';
import { extendToolbar, ElementContainer } from './element-container';
import { type ChangeEvent, useEffect, useState, useRef, useMemo } from 'react';
import { v4 as uuid } from 'uuid';
import { localFileToURL } from '@/utils/file';
import { cn } from '@/lib/utils';

import { translate } from '@/utils/l10n';

// 背景选择器
export const BackgroundPicker = observer(({ store }: { store: StoreType }) => {
  const id = useEditorState(s => s.session.activePageId, store);
  const background = useActivePageValue(page => page.background, store);
  const [draft, setDraft] = useState<ColorGenInput>();
  const value = useMemo(
    () => (typeof background === 'string' ? background : background.stops.map(stop => ({ color: stop.color, percent: stop.offset * 100 }))),
    [background]
  );
  useEffect(() => setDraft(undefined), [id]);

  return (
    <Tooltip>
      <TooltipTrigger delay={0} render={<div className="h-8" />}>
        <ColorPicker
          key={id}
          value={draft ?? value}
          mode={['single', 'gradient']}
          onOpenChange={open => {
            if (!open) setDraft(undefined);
          }}
          onChange={setDraft}
          onChangeComplete={color => {
            const next: Paint = color.isGradient()
              ? {
                  type: typeof background === 'string' ? 'linear' : background.type,
                  angle: typeof background === 'string' ? 0 : background.angle,
                  stops: color.getColors().map(stop => ({ color: stop.color.toRgbString(), offset: stop.percent / 100 })),
                }
              : color.toCssString();
            store.editor.commands.updatePage({ background: next }, `background:${id}`);
            setDraft(undefined);
          }}
        />
      </TooltipTrigger>
      <TooltipContent side="bottom">{translate('toolbar.backgroundColor')}</TooltipContent>
    </Tooltip>
  );
});

// 添加图片
const AddImage = observer(({ store }: { store: StoreType }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const { target } = e;
    if (!target.files || target.files.length === 0) return;

    const page = store.activePage;
    const toastId = toast.loading('图片上传中...');
    try {
      for (const file of Array.from(target.files)) {
        const src = await localFileToURL(file);
        if (typeof src !== 'string') throw new Error('图片读取失败');
        const image = new Image();
        image.src = src;
        await image.decode();
        if (store.editor.getState().session.activePageId !== page.id) {
          toast.dismiss(toastId);
          return;
        }
        const scale = Math.min(1, page.width / image.naturalWidth, page.height / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        const id = uuid();
        store.editor.commands.addImage({ id, src, width, height, x: (page.width - width) / 2, y: (page.height - height) / 2 });
        store.editor.commands.select([id]);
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
      <Button variant="ghost" className="px-2" aria-label={translate('toolbar.addImage')} onClick={() => inputRef.current?.click()}>
        <CirclePlus size={16} />
        {translate('toolbar.addImage')}
      </Button>
      <input ref={inputRef} type="file" style={{ display: 'none' }} onChange={handleFileInput} multiple accept="image/*" />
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
    // 预加载失败时仍可用系统回退字体添加文字。
    void store.editor.commands.loadFont('Roboto').catch(() => {});
  }, [store]);

  const addText = (preset: (typeof TEXT_PRESETS)[number]) => {
    const page = store.activePage;
    const size = (page.width + page.height) / 2160;
    const fontSize = Math.min(preset.fontSize * size, Math.min(page.width, page.height) / 3);
    const id = uuid();
    store.editor.commands.addText({
      id,
      text: translate(preset.textKey),
      fontFamily: 'Roboto',
      fontSize,
      x: page.width / 4,
      y: (page.height - fontSize) / 2,
      width: page.width / 2,
      splitByGrapheme: true,
    });
    store.editor.commands.select([id]);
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
              onClick={() => addText(preset)}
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
export const DefaultToolbar = observer(({ store, components }: PageProps) => {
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
});

export default DefaultToolbar;
