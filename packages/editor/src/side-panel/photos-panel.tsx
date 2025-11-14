import { StoreType } from '../model/store';

export const PhotosPanel = ({ store }: { store: StoreType }) => {
  console.log('PhotosPanel', store);
  return <div>图片面板</div>;
};
