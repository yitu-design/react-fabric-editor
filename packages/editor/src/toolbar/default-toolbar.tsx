import { StoreType } from '../model/store';
import { NavBarGroup } from './toolbar';
import { ColorPicker, Tooltip } from 'antd';
import { Button } from '@/components/ui/button';
import { CirclePlus } from 'lucide-react';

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
const AddText = () => {
  return (
    <div>
      <Button variant="ghost" size="sm">
        <CirclePlus /> add text
      </Button>
    </div>
  );
};

type PageProps = {
  store: StoreType;
  components?: any;
};
const DefaultToolbar = ({ store, components }: PageProps) => {
  console.log(store, components);
  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10, gap: 6 }}>
      <BackgroundPicker />
      <AddImage />
      <AddText />
    </NavBarGroup>
  );
};

export default DefaultToolbar;
