import type { StoreType } from '../model/store';

export const SidePanel = ({ store }: { store: StoreType }) => {
  console.log('store --->12 ', store);
  return (
    <div>
      <div>SidePanel</div>
    </div>
  );
};

export default SidePanel;
