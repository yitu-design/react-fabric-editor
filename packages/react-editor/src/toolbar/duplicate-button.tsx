import { Copy } from 'lucide-react';
import { Tooltip, Button } from '@ydesign/ui-react';
import { StoreType } from '@/model/store';
import { observer } from 'mobx-react-lite';
import { useDuplicateElement } from '@/hooks/use-duplicate-element';

import { translate } from '@/utils/l10n';

export const DuplicateButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, duplicate } = useDuplicateElement({ store });
  return (
    <Tooltip title={translate('toolbar.duplicateElements')} placement="bottom">
      <Button
        variant="ghost"
        tone="neutral"
        size="md"
        iconOnly
        disabled={disabled}
        onClick={() => {
          duplicate();
        }}
      >
        <Copy size={16} />
      </Button>
    </Tooltip>
  );
});
