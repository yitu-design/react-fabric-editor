import { StoreType } from '../model/store';

export const SizePanel = ({ store }: { store: StoreType }) => {
  console.log('SizePanel', store);
  return <div>尺寸调整</div>;
};
