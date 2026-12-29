import { Copy } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import type { StoreType } from '../model/store';
import { useDuplicateElement } from '../hooks/use-duplicate-element';

import { translate } from '@/utils/l10n';

export const DuplicateButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, duplicate } = useDuplicateElement({ store });
  return (
    <Tooltip>
      <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={translate('toolbar.duplicateElements')}
          disabled={disabled}
          onClick={duplicate}
        >
          <Copy size={16} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{translate('toolbar.duplicateElements')}</TooltipContent>
    </Tooltip>
  );
});
