import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
// import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Tooltip } from 'antd';

export const DuplicateButton = () => {
  return (
    <Tooltip title="Duplicate" placement="bottom">
      <Button variant="ghost" size="icon-sm">
        <Copy />
      </Button>
    </Tooltip>
  );
};
