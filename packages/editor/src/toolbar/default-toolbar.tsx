import { StoreType } from '../model/store';
import { ColorPicker, Tooltip } from 'antd';
import { Button } from '@/components/ui/button';
import { CirclePlus } from 'lucide-react';
import { extendToolbar, ElementContainer } from './element-container';
type PageProps = {
  store: StoreType;
  components?: any;
};

// 背景选择器
const BackgroundPicker = () => {
  const DEFAULT_COLOR = [
    {
      color: 'rgb(16, 142, 233)',
      percent: 0,
    },
    {
      color: 'rgb(135, 208, 104)',
      percent: 100,
    },
  ];
  return (
    <Tooltip title="背景颜色">
      <div style={{ height: 32 }}>
        <ColorPicker
          defaultValue={DEFAULT_COLOR}
          allowClear
          mode={['single', 'gradient']}
          onChangeComplete={color => {
            console.log(color.toCssString());
          }}
        />
      </div>
    </Tooltip>
  );
};

// 添加图片
const AddImage = () => {
  return (
    <div>
      <Button variant="ghost" size="sm">
        <CirclePlus /> add image
      </Button>
    </div>
  );
};

// 添加文字
const AddText = ({ store }: { store: StoreType }) => {
  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          store.editor?.objectsHandlers.add();
        }}
      >
        <CirclePlus /> add text
      </Button>
    </div>
  );
};

const PROPS_MAP: { [key: string]: any } = {
  DefaultBackgroundPicker: BackgroundPicker,
  DefaultAddImage: AddImage,
  DefaultAddText: AddText,
};

const DefaultToolbar = ({ store, components }: PageProps) => {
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
