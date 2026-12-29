import type { StoreType } from '../model/store';
import { observer } from 'mobx-react-lite';
import { Button } from '@/components/ui/button';
import { useSelection } from '../hooks';

import { translate } from '@/utils/l10n';

export const GroupButton = observer(({ store }: { store: StoreType }) => {
  const { elements } = useSelection(store);
  const ungroup = elements.length === 1 && elements[0].type === 'group';
  if (!ungroup && elements.length < 2) return null;

  return (
    <Button
      variant="ghost"
      disabled={elements.some(element => element.locked)}
      onClick={() => {
        if (ungroup) store.editor.commands.ungroupSelection();
        else store.editor.commands.groupSelection();
      }}
    >
      {translate(ungroup ? 'toolbar.ungroupElements' : 'toolbar.groupElements')}
    </Button>
  );
});
