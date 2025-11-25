import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Layers } from 'lucide-react';

export const PositionPicker = () => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">
          <Layers /> Position
        </Button>
      </PopoverTrigger>
      <PopoverContent>
        <div className="text-sm">位置组件</div>
      </PopoverContent>
    </Popover>
  );
};
