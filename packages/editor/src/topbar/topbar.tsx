import styled from 'styled-components';
import { observer } from 'mobx-react-lite';
import type { StoreType } from '@/model/store';
import { DownloadButton } from '@/toolbar/download-button';
import { FileMenu } from './file-menu';
import type { ProjectType } from '../project';
import { useProject } from '../project';

import { Input, Tooltip, Button, theme } from 'antd';
import { CloudUpload, Loader, Check } from 'lucide-react';
import { translate } from '@/utils/l10n';
import { pxToUnitRounded } from '@/utils/unit';

const NavbarContainer = styled('div')`
  white-space: nowrap;
  height: 50px;
  padding: 0 15px;
  position: relative;
  width: 100%;
  z-index: 10;

  @media screen and (max-width: 500px) {
    overflow-x: auto;
    overflow-y: hidden;
    max-width: 100vw;
  }
`;

const NavInner = styled('div')`
  @media screen and (max-width: 500px) {
    display: flex;
  }
`;
const NavbarLeft = styled('div')`
  float: left;
  display: flex;
  align-items: center;
  height: 50px;
`;
const NavbarRight = styled('div')`
  float: right;
  display: flex;
  align-items: center;
  height: 50px;
`;

// 保存状态
const statusConfig: Record<string, { icon: React.ReactNode; textKey: string; color?: string }> = {
  loading: {
    icon: <CloudUpload size={16} style={{ display: 'flex', animation: 'spin 1s linear infinite' }} />,
    textKey: 'topbar.statusLoading',
  },
  saved: {
    icon: <Check size={16} style={{ display: 'flex', color: '#52c41a' }} />,
    textKey: 'topbar.statusSaved',
    color: '#52c41a',
  },
  'has-changes': {
    icon: <CloudUpload size={16} style={{ display: 'flex', color: '#faad14' }} />,
    textKey: 'topbar.statusHasChanges',
    color: '#faad14',
  },
  saving: {
    icon: <Loader size={16} style={{ display: 'flex', animation: 'spin 1s linear infinite' }} />,
    textKey: 'topbar.statusSaving',
  },
};

const Status = observer(({ project }: { project: ProjectType }) => {
  const config = statusConfig[project.status] || statusConfig.saved;
  return (
    <Tooltip title={translate(config.textKey)}>
      <Button
        type="text"
        style={{ marginLeft: 14, color: config.color }}
        icon={config.icon}
        onClick={() => {
          if (project.status === 'loading' || project.status === 'saved') {
            project.save();
          }
        }}
      >
        {translate(config.textKey)}
      </Button>
    </Tooltip>
  );
});

export const Topbar = observer(({ store }: { store: StoreType }) => {
  const project = useProject();
  const { token } = theme.useToken();

  return (
    <NavbarContainer
      className="topbar"
      style={{
        backgroundColor: token.colorBgContainer,
        color: token.colorText,
        borderBottom: `1px solid ${token.colorBorder}`,
      }}
    >
      <NavInner>
        <NavbarLeft>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingRight: 16,
              paddingLeft: 16,
              userSelect: 'none',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="20" height="20" fill="rgb(22, 119, 255)"></rect>
            </svg>
            <span style={{ fontWeight: 500, fontSize: 20, lineHeight: '100%', letterSpacing: 0.25 }}>Ydesign</span>
          </div>
          {/* <Divider orientation="vertical" style={{ height: '1.3em', borderColor: '#ebe6e7' }} /> */}
          <FileMenu store={store} project={project} />
          <div
            style={{
              paddingLeft: 10,
              maxWidth: 200,
            }}
          >
            <Input placeholder={translate('topbar.editableTextPlaceholder')}></Input>
          </div>
          <div style={{ paddingLeft: 16, fontSize: 14 }} className="text-gray-600">
            {pxToUnitRounded({ px: store.width, unit: store.unit as any, dpi: store.dpi, precious: 0 })} x{' '}
            {pxToUnitRounded({ px: store.height, unit: store.unit as any, dpi: store.dpi, precious: 0 })} {store.unit}
          </div>

          <Status project={project}></Status>
        </NavbarLeft>
        <NavbarRight>
          <DownloadButton store={store}></DownloadButton>
        </NavbarRight>
      </NavInner>
    </NavbarContainer>
  );
});
