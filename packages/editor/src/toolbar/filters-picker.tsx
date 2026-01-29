import { Popover, Button } from 'antd';
import { observer } from 'mobx-react-lite';
import { Sparkles } from 'lucide-react';
import { StoreType } from '../model/store';
import { FabricObject } from '@ydesign/core';
import { isVectorShape } from '../utils';

// 图片
// 文字
// 形状
// 他们会共用这个组件

export const FiltersPicker = observer(
  ({ element, store, elements }: { elements?: Array<FabricObject>; element?: FabricObject; store: StoreType }) => {
    const b = elements || [element];
    const currentElement = b[0];
    const isText = currentElement?.type === 'textbox';
    const isImage = currentElement?.type === 'image';
    const isShape = isVectorShape(currentElement);
    const v = isImage || isShape; // 图片或形状都可以用的
    console.log('是不是文字', isText);
    console.log('是不是图片', isImage);
    console.log('是不是形状', isShape);
    console.log(store);

    return (
      <Popover trigger="click" content={<div>效果</div>}>
        <Button
          type="text"
          icon={<Sparkles size={16} style={{ display: 'flex' }} />}
          styles={{
            root: {
              padding: '0 6px',
            },
          }}
        >
          Effects
        </Button>
      </Popover>
    );
  }
);
