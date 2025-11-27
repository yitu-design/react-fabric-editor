import { NavBarGroup } from './toolbar';
import { Button } from '@/components/ui/button';
// import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Tooltip } from 'antd';
import { Undo2, Redo2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';

export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip title="撤销" placement="bottom">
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
      </Tooltip>
      <Tooltip title="重做" placement="bottom">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            console.log('redo', store);
          }}
        >
          <Redo2 />
        </Button>
      </Tooltip>
    </NavBarGroup>
  );
});
