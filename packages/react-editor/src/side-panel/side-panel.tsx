import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { useRef, useLayoutEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { SectionTab } from './tab-button';
export { SectionTab } from './tab-button';
import { LayoutTemplate, TypeOutline, Image, Shapes, Upload, Wallpaper, Layers, ImageUpscale, Contact, Eraser } from 'lucide-react';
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
import { IdphotoPanel } from './idphoto-panel';
import { InpaintPanel } from './inpaint-panel';

import { tokens } from '@ydesign/ui-tokens';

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
  @media screen and (min-width: 501px) {
    overflow-y: auto;
    overflow-x: hidden;
    min-width: 72px;
  }
  ${mobileStyle(`
    width: 100%;
    overflow: auto;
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
      position: absolute;
      bottom: 62px;
      z-index: 100;
      height: 50vh !important;
      width: 100%;
      padding-top: 20px !important;
      border-radius: 15px 15px 0px 0px;
    }
  `)}
`;

// 移动端的遮罩层
const MaskContainer = styled.div`
  display: none;
  ${mobileStyle(`
    position: absolute;
    bottom: 62px;
    display: block;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.5);
    z-index: 1;
  `)}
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
export const IdphotoSection: Section = {
  name: 'idphoto',
  visibleInList: false,
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.idphoto'), ...props }}>
        <Contact style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <IdphotoPanel store={store} />;
  },
};
export const InpaintSection: Section = {
  name: 'inpaint',
  visibleInList: false,
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: translate('sidePanel.inpaint'), ...props }}>
        <Eraser style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <InpaintPanel store={store} />;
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
  // 特殊的section
  IdphotoSection,
  InpaintSection,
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
  const Panel = defaultSections.find(item => {
    return item.name === store.openedSidePanel;
  })?.Panel;
  const tabsRef = useRef<HTMLDivElement>(null);
  // 这些 panel 打开时不允许通过点击关闭（消除笔、证件照排版）
  const NON_CLOSABLE_PANELS = ['inpaint', 'idphoto'];
  const isNonClosable = NON_CLOSABLE_PANELS.includes(store.openedSidePanel);
  return (
    <SidePanelContainer
      className={`bp5-navbar design-side-panel ${store.openedSidePanel ? '' : 'collapsed'}`}
      style={{ backgroundColor: tokens.color.bgContainer.css, color: tokens.color.text.css }}
    >
      <SideTabsContainer className="design-side-tabs-container" ref={tabsRef} style={{ borderRight: `1px solid ${tokens.color.border.css}` }}>
        <SideTabsInner className="design-side-tabs-inner">
          {renderSections.map(({ name, Tab }) => {
            return (
              <Tab
                key={name}
                active={store.openedSidePanel === name}
                onClick={() => {
                  // 特殊模式下不允许关闭 panel
                  if (isNonClosable) return;
                  if (name === store.openedSidePanel) {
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
      {Panel && (
        <PanelContainer
          className={clsx('bp5-navbar design-panel-container')}
          style={{ borderRight: `1px solid ${tokens.color.border.css}`, backgroundColor: tokens.color.bgContainer.css, overflow: 'hidden' }}
          onClick={e => {
            // 特殊模式下不允许关闭 panel
            if (isNonClosable) return;
            const closePanel = (e.target as HTMLElement).closest('.design-close-panel');
            const mobile = (e.target as HTMLElement).closest('.design-mobile');
            closePanel && (isMobile || mobile) && store.openSidePanel('');
          }}
        >
          <Panel store={store} />
        </PanelContainer>
      )}
      {store.openedSidePanel && !isNonClosable && <MaskContainer onClick={() => store.openSidePanel('')} className="design-mask" />}
      {store.openedSidePanel && !isNonClosable && <HideButton onClick={() => store.openSidePanel('')} />}
    </SidePanelContainer>
  );
});

export default SidePanel;
