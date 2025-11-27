import { Button } from '@/components/ui/button';
import { Blend } from 'lucide-react';
import { Popover, Tooltip } from 'antd';
import { useState } from 'react';

export const OpacityPicker = () => {
  const [open, setOpen] = useState(false);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
  };
  return (
    <Tooltip title="Opacity" placement="bottom">
      <Popover content={<div>Opacity Opacity</div>} trigger="click" open={open} onOpenChange={handleOpenChange}>
        <Button variant="ghost" size="icon-sm">
          <Blend />
        </Button>
      </Popover>
    </Tooltip>
  );
};
