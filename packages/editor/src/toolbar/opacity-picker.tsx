import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Blend } from 'lucide-react';
// import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

export const OpacityPicker = () => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">
          <Blend /> Opacity
        </Button>
      </PopoverTrigger>
      <PopoverContent>Opacity</PopoverContent>
    </Popover>
  );
};
