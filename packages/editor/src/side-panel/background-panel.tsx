import { StoreType } from '../model/store';

export const BackgroundPanel = ({ store }: { store: StoreType }) => {
  console.log('BackgroundPanel', store);
  return <div>背景</div>;
};
