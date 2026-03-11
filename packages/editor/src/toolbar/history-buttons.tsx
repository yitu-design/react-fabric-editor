import { NavBarGroup } from './toolbar';
import { Tooltip, Button } from 'antd';
import { Undo2, Redo2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { useEffect, useState } from 'react';

import { translate } from '@/utils/l10n';

export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  const [status, setStatus] = useState({
    hasUndo: false,
    hasRedo: false,
  });
  useEffect(() => {
    const editor = store.editor;
    const watcher = (data: { hasUndo: boolean; hasRedo: boolean }) => {
      setStatus(data);
    };
    if (editor) {
      editor.on('history:changed', watcher);
    }
    return () => {
      if (editor) {
        editor.off('history:changed', watcher);
      }
    };
  }, [store.editor]);
  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip title={translate('toolbar.undo')} placement="bottom">
        <Button
          type="text"
          disabled={!status.hasUndo}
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
          disabled={!status.hasRedo}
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
