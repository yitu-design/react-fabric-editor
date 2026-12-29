import { observer } from 'mobx-react-lite';
import { NavBarGroup } from './toolbar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Undo2, Redo2 } from 'lucide-react';
import type { StoreType } from '../model/store';
import { useHistory } from '../hooks';

import { translate } from '@/utils/l10n';

export const HistoryButtons = observer(({ store }: { store: StoreType }) => {
  const { canUndo, canRedo, undo, redo } = useHistory(store);

  return (
    <NavBarGroup style={{ flexShrink: 0, paddingRight: 10 }}>
      <Tooltip>
        <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
          <Button
            variant="ghost"
            size="icon"
            disabled={!canUndo}
            aria-label={translate('toolbar.undo')}
            onClick={() => undo()}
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
            disabled={!canRedo}
            aria-label={translate('toolbar.redo')}
            onClick={() => redo()}
          >
            <Redo2 size={16} />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{translate('toolbar.redo')}</TooltipContent>
      </Tooltip>
    </NavBarGroup>
  );
});
