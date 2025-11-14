import { StoreType } from '../model/store';

export const TextPanel = ({ store }: { store: StoreType }) => {
  console.log('TextPanel', store);
  return <div>文本面板</div>;
};
