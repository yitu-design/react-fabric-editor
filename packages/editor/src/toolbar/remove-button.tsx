import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { Tooltip } from 'antd';
export const RemoveButton = () => {
  return (
    <Tooltip title="Remove" placement="bottom">
      <Button variant="ghost" size="icon-sm">
        <Trash2 />
      </Button>
    </Tooltip>
  );
};
