import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { observer } from 'mobx-react-lite';
import { SectionTab } from './tab-button';
export { SectionTab } from './tab-button';
import { LayoutTemplate, TypeOutline, Image, Shapes, Upload, Wallpaper, Layers, ImageUpscale } from 'lucide-react';
import { clsx } from 'clsx';
import { useMobile, mobileStyle } from '../utils/screen';
import { translate } from '../utils/l10n';

import { TemplatesPanel } from './templates-panel';
import { TextPanel } from './text-panel';
import { PhotosPanel } from './photos-panel';
import { ShapesPanel } from './shapes-panel';
import { UploadPanel } from './upload-panel';
import { BackgroundPanel } from './background-panel';
import { LayersPanel } from './layers-panel';
import { SizePanel } from './size-panel';

interface SectionTabProps {
  onClick: any;
  active: boolean;
}

export type Section = {
  name: string;
  Tab: React.ComponentType<SectionTabProps>;
  Panel: React.ComponentType<{
    store: StoreType;
  }>;
  visibleInList?: boolean;
  /** 打开后不允许点击遮罩 / Tab 关闭（如消除笔、证件照等沉浸式工作流） */
  nonClosable?: boolean;
};

interface SidePanelProps {
  store: StoreType;
  sections?: Section[] | string[];
  defaultSection?: string;
}

const SidePanelContainer = styled.div`
  display: flex;
  height: 100% !important;
  padding: 0px !important;
  position: relative;
  ${mobileStyle(`
    height: auto !important;
    width: 100%;
    position: relative;
  `)}
`;

const SideTabsContainer = styled.div`
  overflow-y: auto;
  overflow-x: hidden;
  min-width: 72px;
  ${mobileStyle(`
    width: 100%;
    overflow: auto;
    min-width: 0;
  `)}
`;

const SideTabsInner = styled.div`
  display: flex;
  flex-direction: column;
  ${mobileStyle(`
    flex-direction: row;
    min-width: min-content;
  `)}
`;

const PanelContainer = styled.div`
  padding: 10px 10px 0px 10px !important;
  height: 100% !important;

  &.bp5-navbar {
    width: 350px;
  }

  &.bp5-navbar.collapsed {
    width: 0px;
  }

  ${mobileStyle(`
    &.bp5-navbar {
      position: fixed;
      left: 0;
      bottom: 54px;
      /* 高于 body 上的遮罩 portal */
      z-index: 1001;
      height: 50vh !important;
      width: 100%;
      padding-top: 20px !important;
      border-radius: 15px 15px 0px 0px;
    }
  `)}
`;

// 挂到 document.body，避开编辑器 / Topbar 各自的 stacking context
const MaskContainer = styled.div`
  position: fixed;
  inset: 0 0 54px 0;
  width: 100vw;
  background-color: rgba(0, 0, 0, 0.45);
  z-index: 1000;
`;

const HideButtonContainer = styled.div`
  position: absolute;
  right: 1px;
  top: 50%;
  height: 96px;
  width: 15px;
  fill: white;
  cursor: pointer;
  z-index: 10;
  transform: translate(100%, -50%);

  ${mobileStyle(`
    display: none;
  `)}
`;

const HideButton = ({ onClick }: { onClick: () => void }) => (
  <HideButtonContainer onClick={onClick}>
    <div>
      <button className="grid relative justify-center arrow cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 96" width="13" height="96" fill="none">
          <path d="M0,0 h1 c0,20,12,12,12,32 v32 c0,20,-12,12,-12,32 H0 z" className="fill-white dark:fill-[#0b0809]"></path>
          <path
            d="M0.5,0 c0,20,12,12,12,32 v32 c0,20,-12,12,-12,32"
            className="fill-white stroke-gray-200 dark:fill-[#0b0809] dark:stroke-[#0b0809]"
          ></path>
        </svg>
        <div className="absolute self-center">
          <span className="w-3 h-3 text-block inline-flex items-center box-border dark:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12">
              <path fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.25" d="M7 3.17 4.88 5.3a1 1 0 0 0 0 1.42L7 8.83"></path>
            </svg>
          </span>
        </div>
      </button>
    </div>
  </HideButtonContainer>
);

export const TemplatesSection: Section = {
  name: 'templates',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.templates'), ...props }}>
        <LayoutTemplate style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <TemplatesPanel store={store} />;
  },
};
export const TextSection: Section = {
  name: 'text',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.text'), ...props }}>
        <TypeOutline style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <TextPanel store={store} />;
  },
};
export const PhotosSection: Section = {
  name: 'photos',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.photos'), ...props }}>
        <Image style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <PhotosPanel store={store} />;
  },
};
export const ShapesSection: Section = {
  name: 'shapes',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.shapes'), ...props }}>
        <Shapes style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <ShapesPanel store={store} />;
  },
};
export const UploadSection: Section = {
  name: 'upload',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.upload'), ...props }}>
        <Upload style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <UploadPanel store={store} />;
  },
};
export const BackgroundSection: Section = {
  name: 'background',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.background'), ...props }}>
        <Wallpaper style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <BackgroundPanel store={store} />;
  },
};
export const LayersSection: Section = {
  name: 'layers',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.layers'), ...props }}>
        <Layers style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <LayersPanel store={store} />;
  },
};
export const SizeSection: Section = {
  name: 'size',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.resize'), ...props }}>
        <ImageUpscale style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <SizePanel store={store} />;
  },
};
export const DEFAULT_SECTIONS: Section[] = [
  TemplatesSection,
  TextSection,
  PhotosSection,
  ShapesSection,
  UploadSection,
  BackgroundSection,
  LayersSection,
  SizeSection,
];

export const SidePanel: React.FC<SidePanelProps> = observer(({ store, sections, defaultSection = 'templates' }) => {
  (() => {
    const n = useRef(true);
    n.current && ((n.current = false), store.openSidePanel(defaultSection));
  })();
  const isMobile = useMobile();
  useLayoutEffect(() => {
    if (isMobile) {
      store.openSidePanel('');
    } else {
      store.openSidePanel(defaultSection);
    }
  }, [isMobile]);

  const defaultSections = (() => {
    if (!sections) return [...DEFAULT_SECTIONS];
    // 支持传入 string[] (name 列表)，从 DEFAULT_SECTIONS 中筛选
    if (typeof sections[0] === 'string') {
      const names = sections as string[];
      return DEFAULT_SECTIONS.filter(s => names.includes(s.name));
    }
    return [...(sections as Section[])];
  })();

  const renderSections = defaultSections.filter(item => {
    return item.visibleInList !== false || item.name === defaultSection;
  });
  const currentSection = defaultSections.find(item => item.name === store.openedSidePanel);
  const Panel = currentSection?.Panel;
  const tabsRef = useRef<HTMLDivElement>(null);
  const isNonClosable = currentSection?.nonClosable === true;
  const handlePanelClick = (e: React.MouseEvent) => {
    if (isNonClosable) return;
    const closePanel = (e.target as HTMLElement).closest('.yd-close-panel');
    const mobile = (e.target as HTMLElement).closest('.yd-mobile');
    closePanel && (isMobile || mobile) && store.openSidePanel('');
  };
  const panelNode = Panel ? (
    <PanelContainer
      className={clsx('bp5-navbar design-panel-container border-r border-border bg-background')}
      style={{ overflow: 'hidden' }}
      onClick={handlePanelClick}
    >
      <Panel store={store} />
    </PanelContainer>
  ) : null;

  return (
    <SidePanelContainer className={`bp5-navbar design-side-panel bg-background text-foreground ${store.openedSidePanel ? '' : 'collapsed'}`}>
      <SideTabsContainer className="design-side-tabs-container border-r border-border" ref={tabsRef}>
        <SideTabsInner className="design-side-tabs-inner">
          {renderSections.map(({ name, Tab }) => {
            return (
              <Tab
                key={name}
                active={store.openedSidePanel === name}
                onClick={() => {
                  // 特殊模式下不允许关闭 panel
                  if (isNonClosable) return;
                  // 仅移动端：再点当前 Tab 关闭面板（桌面端保持打开，用侧边收起按钮）
                  if (name === store.openedSidePanel && isMobile) {
                    store.openSidePanel('');
                  } else {
                    store.openSidePanel(name);
                  }
                }}
              />
            );
          })}
        </SideTabsInner>
      </SideTabsContainer>
      {isMobile && panelNode
        ? createPortal(
            <>
              {!isNonClosable && (
                <MaskContainer onClick={() => store.openSidePanel('')} className="yd-close-panel" />
              )}
              {panelNode}
            </>,
            document.body
          )
        : panelNode}
      {store.openedSidePanel && !isNonClosable && <HideButton onClick={() => store.openSidePanel('')} />}
    </SidePanelContainer>
  );
});

export default SidePanel;
