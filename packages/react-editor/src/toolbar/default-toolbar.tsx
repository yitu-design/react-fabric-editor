import { StoreType } from '../model/store';
import { ColorPicker } from 'antd';
import type { ColorPickerProps, GetProp } from 'antd';
import { Button, Tooltip, message } from '@ydesign/ui-react';
import { CirclePlus } from 'lucide-react';
import { extendToolbar, ElementContainer } from './element-container';
import { ChangeEvent, useState, useRef, useMemo } from 'react';
import { cssGradient2FabricGradient } from '@ydesign/core';
import { localFileToURL } from '@/utils/file';
import { uploadImage } from '@/utils/api';
import axios from '@/utils/use-axios';
import type { ApiResponse } from '@/utils/use-axios';
import { convertFillToPickerValue, getRandomColor } from '@/utils';
import { observer } from 'mobx-react-lite';

import { translate } from '@/utils/l10n';

type Color = GetProp<ColorPickerProps, 'value'>;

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
    <Tooltip title={translate('toolbar.backgroundColor')}>
      <div style={{ height: 32 }}>
        <ColorPicker
          value={pickerValue}
          allowClear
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
      </div>
    </Tooltip>
  );
});

// 添加图片
const AddImage = observer(({ store }: { store: StoreType }) => {
  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const { target } = e;
    if (!target.files || target.files.length === 0) return;

    message.loading('图片上传中...', 0);
    for (const file of target.files) {
      let url: any;
      if (store.token) {
        // 有 token，上传到 COS
        const post = uploadImage();
        const formData = new FormData();
        formData.append('file', file);
        formData.append('isTemporary', 'true');
        const res = (await axios.post(post.url, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })) as ApiResponse<{ url: string; width: number; height: number }>;
        url = res.result.url;
      } else {
        // 本地模式
        url = await uploadFunc(file);
      }
      const options = {
        type: 'image',
        src: url,
      };
      store.editor?.objectsHandler.add(options);
    }

    target.value = '';
    message.destroy();
    message.success('图片上传成功');
  };
  return (
    <div>
      <label htmlFor="input-file">
        <Button
          variant="ghost"
          tone="neutral"
          size="md"
          style={{ padding: '0 8px' }}
          onClick={() => {
            (document.querySelector('#input-file') as HTMLInputElement)?.click();
          }}
          iconLeft={<CirclePlus size={16} />}
        >
          {translate('toolbar.addImage')}
        </Button>
        <input type="file" id="input-file" style={{ display: 'none' }} onChange={handleFileInput} multiple accept="image/*" />
      </label>
    </div>
  );
});

// 添加文字
const AddText = observer(({ store }: { store: StoreType }) => {
  return (
    <div>
      <Button
        variant="ghost"
        tone="neutral"
        size="md"
        style={{ padding: '0 8px' }}
        iconLeft={<CirclePlus size={16} />}
        onClick={() => {
          store.editor?.objectsHandler.add({
            originX: 'left',
            originY: 'top',
            // left: 0,
            // top: 0,
            fontSize: 100,
            textAlign: 'left',
            fill: getRandomColor(), // 使用随机颜色
            text: 'Hello World',
            type: 'textbox',
          });
        }}
      >
        {translate('toolbar.addText')}
      </Button>
    </div>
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
  const currentTextToolbar = extendToolbar({ type: 'text', usedItems: keys, components: components });
  return (
    <ElementContainer
      items={currentTextToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return RenderComponent && <RenderComponent store={store} key={r} />;
      }}
    />
  );
};

export default DefaultToolbar;
