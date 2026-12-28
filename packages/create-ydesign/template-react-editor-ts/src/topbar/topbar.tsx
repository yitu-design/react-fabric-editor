import type { ReactNode } from 'react';
import styled from 'styled-components';
import { observer } from 'mobx-react-lite';
import { useActivePageValue, useEditorState } from '@ydesign/react-editor/hooks';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { DownloadButton } from './download-button';
import { FileMenu } from './file-menu';
import type { ProjectType } from '../project';
import { useProject } from '../project';

import { Input } from '@ydesign/react-editor/components/ui/input';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ydesign/react-editor/components/ui/tooltip';
import { CloudUpload, Loader, Check } from 'lucide-react';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { pxToUnitRounded, type UnitType } from '@ydesign/react-editor/utils/unit';

import { DEFAULT_LOGO } from '../assets/logo';

const NavbarContainer = styled('div')`
  white-space: nowrap;
  height: 55px;
  padding: 0 15px;
  position: relative;
  width: 100%;
  z-index: 10;
  overflow-x: auto;
  overflow-y: hidden;
`;

const NavInner = styled('div')`
  display: flex;
  align-items: center;
  height: 55px;
  min-width: max-content;
`;
const NavbarLeft = styled('div')`
  display: flex;
  align-items: center;
  height: 55px;
  flex-shrink: 0;
`;
const NavbarRight = styled('div')`
  display: flex;
  align-items: center;
  height: 55px;
  flex-shrink: 0;
  margin-left: auto;
  padding-left: 8px;
`;

// 保存状态
const statusConfig: Record<string, { icon: React.ReactNode; textKey: string; color?: string }> = {
  loading: {
    icon: <CloudUpload size={16} style={{ display: 'flex' }} />,
    textKey: 'topbar.statusLoading',
  },
  save: {
    icon: <CloudUpload size={16} style={{ display: 'flex' }} />,
    textKey: 'topbar.statusSave',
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
    icon: <Loader size={16} style={{ display: 'flex' }} />,
    textKey: 'topbar.statusSaving',
  },
};

const Status = observer(({ project }: { project: ProjectType }) => {
  const config = statusConfig[project.status] || statusConfig.saved;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            style={{ marginLeft: 14, color: config.color }}
            onClick={() => {
              if (project.status === 'save' || project.status === 'saved') {
                project.save();
              }
            }}
          />
        }
      >
        {config.icon}
        {translate(config.textKey)}
      </TooltipTrigger>
      <TooltipContent>{translate(config.textKey)}</TooltipContent>
    </Tooltip>
  );
});
export interface TopbarProps {
  store: StoreType;
  /**
   * 自定义 Logo 配置
   * - 传入 string（URL 或 base64）时，自动渲染为 <img>
   * - 传入 ReactNode 时，直接渲染（如 SVG 组件、自定义 JSX 等）
   * - 不传时使用内置默认 Logo
   */
  logo?: ReactNode | string;
  /**
   * Logo 点击回调
   * - 传入函数时，点击 logo 执行该函数
   * - 不传时点击 logo 默认回退上一页（history.back()）
   */
  onLogoClick?: () => void;
}
export const Topbar = observer(({ store, logo, onLogoClick }: TopbarProps) => {
  const project = useProject();
  const width = useActivePageValue(page => page.width, store);
  const height = useActivePageValue(page => page.height, store);
  const rawUnit = useEditorState(state => state.document.unit, store);
  const unit: UnitType = rawUnit === 'pt' || rawUnit === 'mm' || rawUnit === 'cm' || rawUnit === 'in' ? rawUnit : 'px';
  const dpi = useEditorState(state => state.document.dpi ?? 72, store);

  // 根据 logo prop 类型决定渲染内容
  const logoImg = <img src={typeof logo === 'string' ? logo : DEFAULT_LOGO} style={{ height: 28, flexShrink: 0, width: 'auto' }} />;
  const logoElement = logo === undefined || typeof logo === 'string' ? logoImg : logo;

  const logoContent = (
    <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => (onLogoClick ? onLogoClick() : window.history.back())}>
      {logoElement}
    </div>
  );

  return (
    <NavbarContainer
      className="topbar"
      style={{
        backgroundColor: 'var(--background)',
        color: 'var(--foreground)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <NavInner>
        <NavbarLeft>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            {logoContent}
          </div>
          {/* <Divider orientation="vertical" style={{ height: '1.3em', borderColor: '#ebe6e7', marginLeft: 15 }} /> */}
          <FileMenu store={store} project={project} />
          <div
            style={{
              paddingLeft: 10,
              maxWidth: 200,
            }}
          >
            <Input
              value={project.name}
              placeholder={translate('topbar.editableTextPlaceholder')}
              onChange={e => (project.name = e.target.value)}
            ></Input>
          </div>
          <div style={{ paddingLeft: 16, fontSize: 14 }} className="text-gray-600">
            {pxToUnitRounded({ px: width, unit, dpi, precious: 0 })} x{' '}
            {pxToUnitRounded({ px: height, unit, dpi, precious: 0 })} {unit}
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
