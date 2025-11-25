import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

export const DuplicateButton = () => {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm">
          <Copy />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Duplicate</TooltipContent>
    </Tooltip>
  );
};
