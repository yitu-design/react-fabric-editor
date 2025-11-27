import { Button } from '@/components/ui/button';
import { Layers } from 'lucide-react';
import { Popover } from 'antd';

export const PositionPicker = () => {
  return (
    <Popover content={<div>Position Position</div>} trigger="click" placement="bottom">
      <Button variant="ghost" size="sm">
        <Layers /> Position
      </Button>
    </Popover>
  );
};
