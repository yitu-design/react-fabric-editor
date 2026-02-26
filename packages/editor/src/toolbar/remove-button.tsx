import { Trash2 } from 'lucide-react';
import { Tooltip, Button } from 'antd';
import { StoreType } from '../model/store';
import { useRemoveElement } from '@/hooks/use-remove-element';
import { observer } from 'mobx-react-lite';

import { translate } from '@/utils/l10n';

export const RemoveButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, remove } = useRemoveElement({ store });
  return (
    <Tooltip title={translate('toolbar.removeElements')} placement="bottom">
      <Button
        type="text"
        styles={{ root: { padding: '0 7px' } }}
        disabled={disabled}
        onClick={() => {
          remove();
        }}
      >
        <Trash2 size={16} />
      </Button>
    </Tooltip>
  );
});
