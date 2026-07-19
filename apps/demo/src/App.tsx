import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { Pages } from '@ydesign/react-editor/pages';
import { useProject } from './project';
import { Topbar } from './topbar/topbar';
import { setTranslations } from '@ydesign/react-editor/config';
import { ThemeSwitcher } from '@ydesign/react-editor/theme';
import { Spinner } from '@ydesign/react-editor/components/ui/spinner';
import { Toaster } from '@ydesign/react-editor/components/ui/sonner';

import type { ParamsType } from './main';

import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { unitToPx } from '@ydesign/react-editor/utils/unit';
import { translate } from '@ydesign/react-editor/utils/l10n';

// 样式在 main.tsx 引入（react-editor + demo Tailwind）
// 语言包
import zhCh from './translations/zh-ch.json';
import enUs from './translations/en.json';
import { resolveSections } from './sections';
import { toolbarComponents } from './toolbar';

// mock数据
import mockData from './old.data.json';
console.log('mockData ---> ', mockData);
function App({ store, params }: { store: StoreType; params: ParamsType }) {
  const project = useProject();
  /**
   * 接入 @ydesign/react-editor/theme（明暗 + 主色预设，同时驱动 shadcn 与过渡期 ui-tokens）。
   */

  const loadData = async () => {
    /**
     * Demo 启动加载：
     * 1) createEmptyPoster → 空白画布（尺寸/背景/默认文案或 open 图）
     * 2) 否则 → project.firstLoad（远程 id 或本地多页草稿）
     * 3) 拉全局字体
     * 4) ensurePagesInitialized：把当前画布登记为至少 1 页（供 Pages UI / toDocumentJSON）
     */
    if (params.createEmptyPoster) {
      console.log('params.createEmptyPoster', params.createEmptyPoster);
      // 创建空白模式
      project.createEmptyPoster = params.createEmptyPoster;
      const rawWidth = Number(params.width) || 1000;
      const rawHeight = Number(params.height) || 1000;
      const unit = params.unit || 'px';
      const dpi = Number(params.dpi || store.dpi || 72);
      // 传入的宽高是对应单位的值，需要转换为 px 存储
      const widthPx = unitToPx({ unitVal: rawWidth, dpi, unit });
      const heightPx = unitToPx({ unitVal: rawHeight, dpi, unit });
      let bgColor = '#ffffff';
      try {
        const info = params.createInfo ? JSON.parse(params.createInfo) : {};
        bgColor = info?.bg?.backgroundColor || '#ffffff';
      } catch {}
      store.setSize({ width: Math.round(widthPx), height: Math.round(heightPx) });
      store.setUnit({ unit, dpi });
      store.setBackgroundColor(bgColor, false); // 会有个延迟保存的操作

      // 判断是否为图片打开模式（open 参数双重编码）
      const openParam = params.open;
      if (openParam) {
        const imageUrl = decodeURIComponent(decodeURIComponent(openParam));
        await store.addElement(
          {
            type: 'image',
            src: imageUrl,
            left: 0,
            top: 0,
            width: Math.round(widthPx),
            height: Math.round(heightPx),
          },
          false, // 是否添加历史记录
          false // 是否默认选中
        );
        // 这个很重要，为了出触发isOne的判断
        store.editor?.objectsHandler.updateContextObjects();
        store.editor?.historyHandler.init();
        project.status = 'save';
      } else {
        // 默认添加一个文字
        const fontSize = 44;
        const size = (widthPx + heightPx) / 2160;
        const minSide = Math.min(widthPx, heightPx);
        const scaledFontSize = Math.min(fontSize * size, minSide / 3);
        const textWidth = widthPx / 2;
        const x = widthPx / 2 - textWidth / 2;
        const y = heightPx / 2 - scaledFontSize / 2;
        await store.addElement(
          {
            type: 'textbox',
            fontFamily: 'Roboto',
            text: '双击编辑文字',
            left: x,
            top: y,
            width: textWidth,
            fontSize: fontSize * size,
            splitByGrapheme: true,
          },
          false
        );
        // 这个很重要，为了出触发isOne的判断
        store.editor?.objectsHandler.updateContextObjects();
        store.editor?.historyHandler.init();
        project.status = 'save';
      }
    } else {
      project.firstLoad();
    }

    // 加载全局字体（直接使用从主入口导入的 replaceGlobalFonts）
    project.getGlobalFont();

    // 空白/远程加载完成后，确保多页列表已有当前画布这一页
    if (store.editor) {
      store.ensurePagesInitialized();
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (project.language.startsWith('zh')) {
      setTranslations(zhCh, { validate: true });
    }
    if (project.language.startsWith('en')) {
      setTranslations(enUs, { validate: true });
    }
  }, [project.language]);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--background)',
      }}
    >
      {/* 演示用主题切换器：明暗 + 11 个主色预设。固定到右上角，仅在 demo 中出现。 */}

      <div
        style={{
          background: 'var(--popover)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'flex-start',
          padding: '10px 15px',
        }}
      >
        <ThemeSwitcher />
      </div>
      <Topbar store={store} logo={null} />
      <div style={{ height: 'calc(100% - 116px)', width: '100vw' }}>
        <DesignEditorContainer className="design-app-container">
          <SidePanelWrap>
            <SidePanel store={store} defaultSection={params.defaultSection || 'templates'} sections={resolveSections(params.sections ?? undefined)} />
          </SidePanelWrap>
          <WorkspaceWrap>
            <Toolbar store={store} downloadButtonEnabled components={toolbarComponents} />
            <Workspace store={store} />
            <ZoomButtons store={store} />
            <RulerButton store={store} />
            <Pages store={store} />
          </WorkspaceWrap>
        </DesignEditorContainer>
      </div>
      {project.status === 'loading' && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: 'white',
            }}
          >
            <div className="flex items-center gap-2">
              <Spinner className="size-5" />
              <span>{translate('topbar.statusLoading')}</span>
            </div>
          </div>
        </div>
      )}
      <Toaster richColors position="top-center" />
    </div>
  );
}

export default observer(App);
