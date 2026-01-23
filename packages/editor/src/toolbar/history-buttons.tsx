import { NavBarGroup } from './toolbar';
import { Button } from '@/components/ui/button';
import { Tooltip } from 'antd';
import { Undo2, Redo2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { useEffect } from 'react';

export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  useEffect(() => {}, [store._updateTrigger]);
  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip title="撤销" placement="bottom">
        <Button
          variant="ghost"
          size="icon"
          disabled={!store.editor?.historyHandler.canUndo()}
          onClick={() => {
            store.editor?.historyHandler.undo();
          }}
        >
          <Undo2 />
        </Button>
      </Tooltip>
      <Tooltip title="重做" placement="bottom">
        <Button
          variant="ghost"
          size="icon"
          disabled={!store.editor?.historyHandler.canRedo()}
          onClick={() => {
            store.editor?.historyHandler.redo();
          }}
        >
          <Redo2 />
        </Button>
      </Tooltip>
    </NavBarGroup>
  );
});
