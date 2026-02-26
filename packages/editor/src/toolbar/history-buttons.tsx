import { NavBarGroup } from './toolbar';
import { Tooltip, Button } from 'antd';
import { Undo2, Redo2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { useEffect } from 'react';

import { translate } from '@/utils/l10n';

export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  useEffect(() => {}, [store._updateHistory]); // 主要是为了触发刷新，执行canUndo和canRedo
  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip title={translate('toolbar.undo')} placement="bottom">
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
      <Tooltip title={translate('toolbar.redo')} placement="bottom">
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
