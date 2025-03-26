/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  Alignment,
  AnchorButton,
  EditableText,
  Navbar,
  // NavbarDivider,
  Popover,
  Position,
  Tooltip,
} from '@blueprintjs/core';

import MdcCloudAlert from '@meronex/icons/mdc/MdcCloudAlert';
import MdcCloudCheck from '@meronex/icons/mdc/MdcCloudCheck';
import MdcCloudSync from '@meronex/icons/mdc/MdcCloudSync';

import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { StoreType } from 'tdesign-editor/lib/model/store';
import { useProject } from '../project';
import { CloudWarning } from './cloud-warning';
import { DownloadButton } from './download-button';
import { FileMenu } from './file-menu';
// import { UserMenu } from './user-menu';

const NavbarContainer = styled('div')`
  white-space: nowrap;
  z-index: 11;
  padding: 0;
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

const StyledEditableText = styled(EditableText)`
  border: 1px solid #ccc;
  padding: 5px 5px;
  border-radius: 6px;

  &:focus {
    border-color: #0052d9;
    box-shadow: 0 0 0 2px rgba(0, 82, 217, 0.1);
  }

  &::before {
    border-radius: 6px;
  }
`;

/**
 * 保存记录
 */
const Status = observer(({ project }: { project: any }) => {
  const Icon = !project.cloudEnabled ? MdcCloudAlert : project.status === 'saved' ? MdcCloudCheck : MdcCloudSync;
  return (
    <Popover
      content={
        <div style={{ padding: '10px', maxWidth: '300px' }}>
          {!project.cloudEnabled && <CloudWarning />}
          {project.cloudEnabled && project.status === 'saved' && (
            <>
              您的数据保存于
              <a href="#" target="_blank" rel="noreferrer">
                腾讯云
              </a>
            </>
          )}
          {project.cloudEnabled && (project.status === 'saving' || project.status === 'has-changes') && '保存中...'}
        </div>
      }
      interactionKind="hover"
      position={Position.BOTTOM}
    >
      <div style={{ padding: '0 5px' }}>
        <Icon className="bp5-icon" style={{ fontSize: 20, opacity: 0.8 }} />
      </div>
    </Popover>
  );
});

interface TopbarProps {
  store: StoreType;
}
const Topbar: React.FC<TopbarProps> = observer(({ store }) => {
  const project = useProject();

  return (
    <NavbarContainer className="bp5-navbar">
      <NavInner>
        <Navbar.Group align={Alignment.LEFT} style={{ gap: 8, padding: '0 15px' }}>
          <Tooltip position={Position.BOTTOM_RIGHT} content="返回首页">
            <AnchorButton href="/" minimal={true} icon="home"></AnchorButton>
          </Tooltip>
          <FileMenu store={store} project={project}></FileMenu>

          <div
            style={{
              maxWidth: '235px',
            }}
          >
            <StyledEditableText placeholder="模板名称" onChange={() => {}} />
          </div>

          <Status project={project} />
        </Navbar.Group>
        <Navbar.Group align={Alignment.RIGHT} style={{ padding: '0 15px' }}>
          <DownloadButton store={store} />
          {/* <NavbarDivider /> */}
          {/* <UserMenu store={store} /> */}
        </Navbar.Group>
      </NavInner>
    </NavbarContainer>
  );
});

export default Topbar;
