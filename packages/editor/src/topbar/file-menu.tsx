import { Dropdown, Button } from 'antd';
import type { MenuProps } from 'antd';
import type { StoreType } from '@/model/store';
import { Menu, Plus } from 'lucide-react';

const items: MenuProps['items'] = [
  {
    label: '创建设计',
    key: '0',
    icon: <Plus size={16} />,
  },
];

export const FileMenu = ({ store }: { store: StoreType }) => {
  console.log('store', store);
  return (
    <>
      <Dropdown menu={{ items }} trigger={['click']} styles={{ root: { width: 168 } }}>
        <Button type="text">
          <Menu size={16} />
        </Button>
      </Dropdown>
    </>
  );
};
