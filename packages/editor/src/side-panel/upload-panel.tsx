import { StoreType } from '../model/store';

export const UploadPanel = ({ store }: { store: StoreType }) => {
  console.log('UploadPanel', store);
  return <div>上传图片</div>;
};

export default UploadPanel;
