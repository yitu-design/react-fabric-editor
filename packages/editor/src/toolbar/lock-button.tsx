import { Button } from '@/components/ui/button';
import { LockKeyholeOpen } from 'lucide-react';
// import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Tooltip } from 'antd';

export const LockButton = () => {
  return (
    <Tooltip title="Lock" placement="bottom">
      <Button variant="ghost" size="icon-sm">
        <LockKeyholeOpen />
      </Button>
    </Tooltip>
  );
};
