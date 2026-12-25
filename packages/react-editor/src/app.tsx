/**
 *  应用入口模块
 *
 * 负责：
 * 1. 定义应用级布局容器组件（DesignEditorContainer、SidePanelWrap、WorkspaceWrap）
 * 2. 组装完整的编辑器 UI（侧边面板 + 工具栏 + 画布工作区 + 缩放按钮）
 * 3. 提供 createDesignEditorApp 工厂函数，一键创建并挂载编辑器实例
 */

import React from 'react';
import styled, { type IStyledComponent } from 'styled-components';
import ReactDOMClient from 'react-dom/client';
import type { Root } from 'react-dom/client';
import Workspace from './canvas/workspace.js';
import Toolbar from './toolbar/toolbar.js';
import SidePanel, { DEFAULT_SECTIONS } from './side-panel/side-panel.js';
import type { Section } from './side-panel/side-panel.js';
import ZoomButtons from './toolbar/zoom-buttons.js';
import { PagesTimeline } from './pages/pages.js';
import { DownloadButton } from './toolbar/download-button.js';
import { mobileStyle } from '@/utils/screen';
import { createStore } from './model/store.js';
import type { StoreType } from './model/store.js';

import './styles/globals.css';

/** 显式标注类型，使生成的类型声明不依赖 styled-components 的内部路径 */
type DivComponent = IStyledComponent<'web', React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;

export const DesignEditorContainer: DivComponent = styled.div.attrs({
  className: 'design-app-container',
})`
  display: flex;
  height: 100%;
  width: 100%;
  max-height: 100vh;
  ${mobileStyle(`
    flex-direction: column-reverse;
  `)}
`;

export const SidePanelWrap: DivComponent = styled.div`
  height: 100%;
  width: auto;
  max-height: 100vh;
  ${mobileStyle(`
    height: auto;
    width: 100vw;
  `)}
`;

export const WorkspaceWrap: DivComponent = styled.div`
  display: flex;
  height: 100%;
  width: 100%;
  /* 允许收缩到剩余宽度，否则内容会把画布区撑出屏幕 */
  min-width: 0;
  flex: 1;
  flex-direction: column;
  position: relative;
`;
// ==================== 应用组件 ====================

interface DesignEditorAppProps {
  store: StoreType;
  style?: React.CSSProperties;
  sections?: string[];
}

/**
 * 编辑器主组件
 *
 * - store: 编辑器 store 实例（由 createStore 创建）
 * - style: 容器自定义样式
 * - sections: 要显示的侧边栏面板名称数组（按名称从 DEFAULT_SECTIONS 中筛选）
 */
export const DesignEditorApp: React.FC<DesignEditorAppProps> = ({ store, style, sections }) => {
  // 根据传入的 section 名称过滤出对应的面板配置
  let activeSections: Section[] = DEFAULT_SECTIONS;

  if (sections) {
    activeSections = sections
      .map(name => {
        const section = DEFAULT_SECTIONS.find(s => s.name === name);
        if (!section) {
          console.error(`Section ${name} not found`);
        }
        return section;
      })
      .filter((s): s is Section => !!s);
  }

  return (
    <DesignEditorContainer className="design-app-container" style={style}>
      <SidePanelWrap>
        <SidePanel store={store} sections={activeSections} />
      </SidePanelWrap>
      <WorkspaceWrap>
        <Toolbar
          store={store}
          components={{
            ActionControls: () => <DownloadButton store={store} />,
          }}
        />
        <Workspace store={store} />
        <ZoomButtons store={store} />
        <PagesTimeline store={store} />
      </WorkspaceWrap>
    </DesignEditorContainer>
  );
};

interface CreateDesignEditorAppOptions {
  container: HTMLElement;
  key: string;
  sections?: string[];
}

/**
 * 创建并挂载编辑器实例
 */
export function createDesignEditorApp({
  container,
  key,
  sections,
}: CreateDesignEditorAppOptions): { store: StoreType; root: Root } {
  const store = createStore({ key });
  const root = ReactDOMClient.createRoot(container);

  root.render(<DesignEditorApp store={store} sections={sections} />);

  // 初始化一个空白页面并清除历史记录
  // store.addPage();
  // store.history.clear();

  return { store, root };
}

/** createDesignEditorApp 的别名，用于演示场景 */
export const createDemoApp = createDesignEditorApp;
