import { Trash2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';

import type { StoreType } from '../model/store';
import { useRemoveElement } from '../hooks/use-remove-element';

import { translate } from '@/utils/l10n';

export const RemoveButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, remove } = useRemoveElement({ store });
  return (
    <Tooltip>
      <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={translate('toolbar.removeElements')}
          disabled={disabled}
          onClick={remove}
        >
          <Trash2 size={16} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{translate('toolbar.removeElements')}</TooltipContent>
    </Tooltip>
  );
});
