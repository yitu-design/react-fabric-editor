import { observer } from 'mobx-react-lite';
import { Popover, Button } from 'antd';
import { Pencil } from 'lucide-react';

export const TextAiWrite = observer(() => {
  return (
    <Popover trigger="click" content={<div>AI write</div>}>
      <Button
        type="text"
        icon={<Pencil size={16} style={{ display: 'flex' }} />}
        styles={{
          root: {
            padding: '0 10px',
          },
        }}
      >
        AI write
      </Button>
    </Popover>
  );
});
