import { StoreType } from '../model/store';
import { ColorPicker, Tooltip, Button } from 'antd';
import { CirclePlus } from 'lucide-react';
import { extendToolbar, ElementContainer } from './element-container';
import { ChangeEvent } from 'react';
import { cssGradient2FabricGradient } from '@ydesign/core';
import { localFileToURL } from '@/utils/file';
import { convertFillToPickerValue, getRandomColor } from '@/utils';

const uploadFunc = async (e: File) => localFileToURL(e);

// 背景选择器
const BackgroundPicker = ({ store }: { store: StoreType }) => {
  const workarea = store.editor?.workareaHandler.workarea;
  const fill = workarea?.fill;
  const value = convertFillToPickerValue(fill);
  return (
    <Tooltip title="背景颜色">
      <div style={{ height: 32 }}>
        <ColorPicker
          value={value}
          allowClear
          mode={['single', 'gradient']}
          onChangeComplete={color => {
            const backgroundColor = color.toCssString();
            if (backgroundColor.includes('gradient')) {
              // 解析为 fabric 认可的渐变色
              const gradient = cssGradient2FabricGradient(backgroundColor);
              store.editor?.workareaHandler.setWorkareaBgColor(gradient);
            } else {
              store.editor?.workareaHandler.setWorkareaBgColor(backgroundColor);
            }
          }}
        />
      </div>
    </Tooltip>
  );
};

// 添加图片
const AddImage = ({ store }: { store: StoreType }) => {
  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const { target } = e;
    if (!target.files || target.files.length === 0) return;

    for (const file of target.files) {
      // 本地模式
      const url = await uploadFunc(file);
      const options = {
        type: 'image',
        src: url,
      };
      store.editor?.objectsHandler.add(options);
    }

    target.value = '';
  };
  return (
    <div>
      <label htmlFor="input-file">
        <Button
          type="text"
          styles={{ root: { padding: '0 8px' } }}
          onClick={() => {
            (document.querySelector('#input-file') as HTMLInputElement)?.click();
          }}
        >
          <CirclePlus size={16} /> add image
        </Button>
        <input type="file" id="input-file" style={{ display: 'none' }} onChange={handleFileInput} multiple accept="image/*" />
      </label>
    </div>
  );
};

// 添加文字
const AddText = ({ store }: { store: StoreType }) => {
  return (
    <div>
      <Button
        type="text"
        styles={{ root: { padding: '0 8px' } }}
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
        <CirclePlus size={16} />
        add text
      </Button>
    </div>
  );
};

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
