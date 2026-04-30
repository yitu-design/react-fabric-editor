import type { MenuProps } from 'antd';
import type { StoreType } from '@/model/store';
import type { ProjectType } from '@/project';

import { Dropdown, Button, Modal } from 'antd';
import { Menu, Plus, Languages, Check } from 'lucide-react';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';

import { CreateDesign } from './create-design';

const { confirm } = Modal;

export const FileMenu = observer(({ store, project }: { store: StoreType; project: ProjectType }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const onClick: MenuProps['onClick'] = ({ key }: { key: string }) => {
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
          // 这个放在编辑器里面的创建设计弹窗，所以需要做出保存提示
          confirm({
            title: '创建设计后，将新建画布，当前海报内容可在作图记录中查看。',
            okText: '确定',
            cancelText: '取消',
            onOk() {
              console.log('OK');
              console.log('size ---> ', size);
              const createInfo = JSON.stringify({ bg: { backgroundColor: size.bgColor } });
              const params = new URLSearchParams({
                create: '',
                createEmptyPoster: 'true',
                createInfo,
                height: String(size.height),
                unit: size.unit,
                width: String(size.width),
              });
              console.log('params 的参数 ---> ', params.toString());
              console.log('需要跳转的编辑器地址', project.urls.editorUrl);
              window.open(`${project.urls.editorUrl}?${params.toString()}`, '_blank');
            },
          });
        }}
        store={store}
        project={project}
      />
    </>
  );
});
