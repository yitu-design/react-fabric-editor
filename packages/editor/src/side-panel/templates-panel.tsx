import { StoreType } from '../model/store';
export const TemplatesPanel = ({ store }: { store: StoreType }) => {
  // console.log('TemplatesPanel', store);
  return (
    <div
      onClick={() => {
        console.log('TemplatesPanel', store);
      }}
    >
      模板中心
    </div>
  );
};
