import type { StoreType } from '@ydesign/react-editor/model/store';
import type { ProjectType } from '../project';
import { Dropdown, Button, Modal } from '@ydesign/ui-react';
import { Menu, Plus, Languages, Check } from 'lucide-react';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { translate } from '@ydesign/react-editor/utils/l10n';

import { CreateDesign } from './create-design';

const { confirm } = Modal;

export const FileMenu = observer(({ store, project }: { store: StoreType; project: ProjectType }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const items = [
    {
      label: translate('topbar.newDesign'),
      key: 'new_design',
      icon: <Plus size={16} />,
    },
    {
      label: translate('topbar.language'),
      key: 'language',
      icon: (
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

  return (
    <>
      <Dropdown
        placement="bottom-start"
        menu={{
          items,
          onClick: ({ key }) => {
            if (key === 'new_design') {
              setIsModalOpen(true);
            }
          },
        }}
        style={{ width: 188 }}
      >
        <Button variant="ghost" tone="neutral" iconOnly>
          <Menu size={16} />
        </Button>
      </Dropdown>
      <CreateDesign
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={size => {
          confirm({
            title: '创建设计后，将新建画布，当前海报内容可在作图记录中查看。',
            okText: '确定',
            cancelText: '取消',
            onOk() {
              console.log(size);
              // const createInfo = JSON.stringify({ bg: { backgroundColor: size.bgColor } });
              // const params = new URLSearchParams({
              //   create: '',
              //   createEmptyPoster: 'true',
              //   createInfo,
              //   height: String(size.height),
              //   unit: size.unit,
              //   width: String(size.width),
              // });
              // window.open(`${project.urls.editorUrl}?${params.toString()}`, '_blank');
            },
          });
        }}
        store={store}
        project={project}
      />
    </>
  );
});
