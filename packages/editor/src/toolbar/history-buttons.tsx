import { NavBarGroup } from './toolbar';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Undo2, Redo2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';

export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled
            onClick={() => {
              console.log('undo', store);
            }}
          >
            <Undo2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>撤销</p>
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              console.log('redo', store);
            }}
          >
            <Redo2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>重做</p>
        </TooltipContent>
      </Tooltip>
    </NavBarGroup>
  );
});
