import { observer } from 'mobx-react-lite';
import { Popover, Button } from '@ydesign/ui-react';
import { Pencil } from 'lucide-react';

import { translate } from '@/utils/l10n';

export const TextAiWrite = observer(() => {
  return (
    <Popover trigger="click" content={<div>AI write</div>}>
      <Button variant="ghost" tone="neutral" size="md" iconLeft={<Pencil size={16} />}>
        {translate('toolbar.aiText.aiWrite')}
      </Button>
    </Popover>
  );
});
