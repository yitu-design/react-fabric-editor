import { NavBarGroup } from './toolbar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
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
      // 挂载 / editor 就绪时主动同步一次，避免错过 init 事件
      const current = editor.historyHandler.getStatus();
      setStatus({ hasUndo: current.hasUndo, hasRedo: current.hasRedo });
    }
    return () => {
      if (editor) {
        editor.off('history:changed', watcher);
      }
    };
  }, [store.editor]);

  // 切页后 history 会 init；再同步一次 UI（emitStatus 是主路径，这里做兜底）
  useEffect(() => {
    const editor = store.editor;
    if (!editor || !store.activePageId) return;
    const current = editor.historyHandler.getStatus();
    setStatus({ hasUndo: current.hasUndo, hasRedo: current.hasRedo });
  }, [store.editor, store.activePageId]);

  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip>
        <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
          <Button
            variant="ghost"
            size="icon"
            disabled={!status.hasUndo}
            aria-label={translate('toolbar.undo')}
            onClick={() => {
              store.editor?.historyHandler.undo();
            }}
          >
            <Undo2 size={16} />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{translate('toolbar.undo')}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
          <Button
            variant="ghost"
            size="icon"
            disabled={!status.hasRedo}
            aria-label={translate('toolbar.redo')}
            onClick={() => {
              store.editor?.historyHandler.redo();
            }}
          >
            <Redo2 size={16} />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{translate('toolbar.redo')}</TooltipContent>
      </Tooltip>
    </NavBarGroup>
  );
});
