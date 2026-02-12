// 消除笔
import { Button } from 'antd';
import { Eraser } from 'lucide-react';

export const ImageEraserPen = () => {
  return (
    <Button
      type="text"
      icon={<Eraser size={16} style={{ display: 'flex' }} />}
      styles={{
        root: {
          padding: '0 7px',
        },
      }}
    >
      Eraser pen
    </Button>
  );
};
