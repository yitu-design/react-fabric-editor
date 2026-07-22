import { NavBarGroup } from './toolbar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Undo2, Redo2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { useEffect } from 'react';

import { translate } from '@/utils/l10n';

/**
 * 撤销 / 重做：走 store.undo / store.redo（统一时间线，按发生顺序倒序）。
 * 按钮状态读 store.hasUndo / hasRedo。
 */
export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  // editor / 切页后同步一次画布栈镜像（必须走 store action，不能在组件里改 MST）
  useEffect(() => {
    const editor = store.editor;
    if (!editor) return;
    const current = editor.historyHandler.getStatus();
    store._syncCanvasHistoryStatus({
      hasUndo: current.hasUndo,
      hasRedo: current.hasRedo,
    });
  }, [store, store.editor, store.activePageId]);

  return (
    <NavBarGroup style={{ float: 'left', paddingRight: 10 }}>
      <Tooltip>
        <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
          <Button
            variant="ghost"
            size="icon"
            disabled={!store.hasUndo}
            aria-label={translate('toolbar.undo')}
            onClick={() => {
              store.undo();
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
            disabled={!store.hasRedo}
            aria-label={translate('toolbar.redo')}
            onClick={() => {
              store.redo();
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
