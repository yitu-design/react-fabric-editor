import { Dropdown, Button } from 'antd';
import type { MenuProps } from 'antd';
import type { StoreType } from '@/model/store';
import type { ProjectType } from '@/project';
import { Menu, Plus, Languages, Check } from 'lucide-react';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';

import { CreateDesign } from './create-design';

export const FileMenu = observer(({ store, project }: { store: StoreType; project: ProjectType }) => {
  const [isModalOpen, setIsModalOpen] = useState(true);

  const items: MenuProps['items'] = [
    {
      label: translate('topbar.newDesign'),
      key: 'new_design',
      icon: <Plus size={16} />,
    },
    {
      label: translate('topbar.language'),
      key: 'language',
      icon: (
        // antd有子元素的menu图标有点对不齐，需要套一层DIV自己控制
        <div style={{ height: 22, display: 'flex', alignItems: 'center' }}>
          <Languages size={16} />
        </div>
      ),
      children: [
        {
          key: 'en',
          label: 'English',
          onClick: () => {
            project.setLanguage('en');
          },
          extra: project.language === 'en' ? <Check size={16} /> : null,
        },
        {
          key: 'zh',
          label: '中文',
          onClick: () => {
            project.setLanguage('zh');
          },
          extra: project.language === 'zh' ? <Check size={16} /> : null,
        },
      ],
    },
  ];

  const onClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'new_design') {
      setIsModalOpen(true);
    }
  };

  return (
    <>
      <Dropdown menu={{ items, onClick }} trigger={['click']} styles={{ root: { width: 188 } }}>
        <Button type="text">
          <Menu size={16} />
        </Button>
      </Dropdown>
      {/* 创建设计的弹窗 */}
      <CreateDesign
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={size => {
          console.log('size ---> ', size);
          // setIsModalOpen(false);
        }}
        store={store}
      />
    </>
  );
});
