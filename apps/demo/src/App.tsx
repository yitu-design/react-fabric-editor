import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { useProject } from '@ydesign/react-editor/project';
import { Topbar } from '@ydesign/react-editor/topbar';
import { setTranslations } from '@ydesign/react-editor/config';

import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';

// 需要引入样式文件
import '@ydesign/react-editor/style.css';
// 模板数据
import templateData from './mock.json';
// 语言包
import zhCh from './translations/zh-ch.json';
import enUs from './translations/en.json';
// 字体包
const fonts = [
  {
    name: '素材集市酷方体',
    fontFamily: 'sucaijishi-kft',
    url: '//static.taishan.qq.com/editor/font_new/sucaijishi-kft_mini.woff2',
    img: '//static.taishan.qq.com/editor/material/a36fba1a-d80d-4069-880d-21544b6fe177.png',
  },
  {
    url: '//static.taishan.qq.com/editor/font/7d731481e9c4c5be457ebf734ae9ba61_mini.woff2',
    name: 'AlibabaPuHuiTi-2-55-Regular',
    fontFamily: 'AlibabaPuHuiTi_2_55_Regular',
    img: '//static.taishan.qq.com/editor/material/90b81794fa29ebd9a96702cbb0adfa34.png',
  },
  {
    url: '//static.taishan.qq.com/editor/font/092a99ee52bbaef7481cc96c5b85b992_mini.woff2',
    name: 'AlibabaPuHuiTi-2-65-Medium',
    fontFamily: 'AlibabaPuHuiTi_2_65_Medium',
    img: '//static.taishan.qq.com/editor/material/45569bf740d700f0533071eac6bb4492.png',
  },
];

function App({ store }: { store: StoreType }) {
  const project = useProject();

  useEffect(() => {
    /**
     * 加载模板数据
     *  如果是 createEmptyPoster 模式表示创建空白页面，不要去加载数据了
     *  type=record 表示记录记录模式
     *  :id 默认是模板模式
     */
    project.firstLoad(templateData);
    // 加载全局字体（直接使用从主入口导入的 replaceGlobalFonts）
    project.getGlobalFont(fonts);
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
      }}
    >
      <Topbar store={store} />
      <div style={{ height: 'calc(100% - 50px)', width: '100vw' }}>
        <DesignEditorContainer className="design-app-container">
          <SidePanelWrap>
            <SidePanel store={store} />
          </SidePanelWrap>
          <WorkspaceWrap>
            <Toolbar store={store} />
            <Workspace store={store} />
            <ZoomButtons store={store} />
          </WorkspaceWrap>
        </DesignEditorContainer>
      </div>
    </div>
  );
}

export default observer(App);
