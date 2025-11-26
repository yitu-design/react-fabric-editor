import { StoreType } from '../model/store';
import { NavBarGroup } from './toolbar';

// 背景选择器
const BackgroundPicker = () => {
  return <div>BackgroundPicker</div>;
};

// 添加图片
const AddImage = () => {
  return <div>AddImage</div>;
};

// 添加文字
const AddText = () => {
  return <div>AddText</div>;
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
