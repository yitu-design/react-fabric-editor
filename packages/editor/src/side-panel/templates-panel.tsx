import { StoreType } from '../model/store';
import { Button } from '@/components/ui/button';

export const TemplatesPanel = ({ store }: { store: StoreType }) => {
  // console.log('TemplatesPanel', store);
  return (
    <div
      onClick={() => {
        console.log('TemplatesPanel', store);
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      模板中心
      <Button
        size="sm"
        onClick={() => {
          // store.editor?.objectsHandler.add();
        }}
      >
        添加文字
      </Button>
      <Button
        size="sm"
        disabled
        onClick={() => {
          const activeObject: any | null = store.editor?.customCanvas.canvas.getActiveObject();
          if (activeObject) {
            const { selectionStart, selectionEnd } = activeObject;
            if (selectionStart !== selectionEnd) {
              console.log('有局部文字选中');
              // 有局部文字选中
              activeObject.setSelectionStyles({ fill: 'red' }, selectionStart, selectionEnd);
            } else {
              // 没有局部文字选中，改整个文本颜色
              activeObject.set({ fill: 'red' });
            }

            store.editor?.customCanvas.canvas.requestRenderAll();
          }
        }}
      >
        设置局部文字为红色
      </Button>
      <Button>添加图片</Button>
    </div>
  );
};
