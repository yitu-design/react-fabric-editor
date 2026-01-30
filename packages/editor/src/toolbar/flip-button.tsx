import { FabricObject } from '@ydesign/core';
import { StoreType } from '@/model/store';
import { Popover, Button } from 'antd';
import { Rotate3d, FlipHorizontal, FlipVertical } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

export const FlipButton = ({ element, elements, store }: { elements?: Array<FabricObject>; element?: FabricObject; store: StoreType }) => {
  console.log(element, elements, store);
  const [state, setState] = useState({ flipX: false, flipY: false });

  const flipHorizontally = useCallback(() => {
    store.editor?.objectsHandler.update({ flipX: !state.flipX });
    setState({ ...state, flipX: !state.flipX });
  }, [store.editor, state]);

  const flipVertically = useCallback(() => {
    store.editor?.objectsHandler.update({ flipY: !state.flipY });
    setState({ ...state, flipY: !state.flipY });
  }, [store.editor, state]);

  useEffect(() => {
    if (element) {
      setState({
        flipX: element.flipX,
        flipY: element.flipY,
      });
    }
  }, [element]);

  return (
    <Popover
      trigger="click"
      content={
        <div style={{ width: 165 }}>
          <Button
            type="text"
            block
            style={{ justifyContent: 'start' }}
            icon={<FlipHorizontal size={16} style={{ display: 'flex' }} />}
            onClick={flipHorizontally}
          >
            Flip horizontally
          </Button>
          <Button
            type="text"
            block
            style={{ justifyContent: 'start' }}
            icon={<FlipVertical size={16} style={{ display: 'flex' }} />}
            onClick={flipVertically}
          >
            Flip vertically
          </Button>
        </div>
      }
    >
      <Button
        type="text"
        icon={<Rotate3d size={16} style={{ display: 'flex' }} />}
        styles={{
          root: {
            padding: '0 10px',
          },
        }}
      >
        Flip
      </Button>
    </Popover>
  );
};
