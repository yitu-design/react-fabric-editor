import { NavBarGroup } from './toolbar';
import { Tooltip, Button } from 'antd';
import { Undo2, Redo2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { useEffect } from 'react';

export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  useEffect(() => {}, [store._updateHistory]);
  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip title="撤销" placement="bottom">
        <Button
          type="text"
          disabled={!store.editor?.historyHandler.canUndo()}
          styles={{
            root: {
              padding: '0 7px',
            },
          }}
          onClick={() => {
            store.editor?.historyHandler.undo();
          }}
        >
          <Undo2 size={16} />
        </Button>
      </Tooltip>
      <Tooltip title="重做" placement="bottom">
        <Button
          type="text"
          disabled={!store.editor?.historyHandler.canRedo()}
          styles={{
            root: {
              padding: '0 7px',
            },
          }}
          onClick={() => {
            store.editor?.historyHandler.redo();
          }}
        >
          <Redo2 size={16} />
        </Button>
      </Tooltip>
    </NavBarGroup>
  );
});
