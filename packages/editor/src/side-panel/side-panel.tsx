import type { StoreType } from '../model/store';

export const SidePanel = ({ store }: { store: StoreType }) => {
  console.log('store --->12 ', store);
  return (
    <div className="bg-white dark:bg-gray-800 dark:text-white">
      <div>SidePanel</div>
    </div>
  );
};

export default SidePanel;
