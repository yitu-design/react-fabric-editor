import { Dropdown, Button } from 'antd';
import type { MenuProps } from 'antd';
import type { StoreType } from '@/model/store';
import { Menu, Plus } from 'lucide-react';

const items: MenuProps['items'] = [
  {
    label: '创建设计',
    key: 'new_design',
    icon: <Plus size={16} />,
  },
];

export const FileMenu = ({ store }: { store: StoreType }) => {
  // console.log('store', store);
  const onClick: MenuProps['onClick'] = ({ key }) => {
    // console.log('key', key);
    if (key === 'new_design') {
      store.editor?.workareaHandler.setSize({ width: 300, height: 1000, isClear: true });
    }
  };
  return (
    <>
      <Dropdown menu={{ items, onClick }} trigger={['click']} styles={{ root: { width: 168 } }}>
        <Button type="text">
          <Menu size={16} />
        </Button>
      </Dropdown>
    </>
  );
};
