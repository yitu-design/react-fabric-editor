import type { StoreType } from '../model/store';

export const Toolbar = ({ store }: { store: StoreType }) => {
  // console.log('store ---> Toolbar', store);
  return (
    <div>
      <button
        className="design-title"
        onClick={() => {
          // console.log('store ---> Toolbar', store.editor);
          store.editor?.objectsHandlers.add();
        }}
      >
        添加文字
      </button>
    </div>
  );
};

export default Toolbar;
