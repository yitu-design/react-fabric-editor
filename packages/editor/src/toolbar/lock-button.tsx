import { Button } from '@/components/ui/button';
import { LockKeyholeOpen } from 'lucide-react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

export const LockButton = () => {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm">
          <LockKeyholeOpen />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Lock</TooltipContent>
    </Tooltip>
  );
};
