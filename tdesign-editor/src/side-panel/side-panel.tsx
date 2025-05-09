import React, { useLayoutEffect, useRef } from 'react';
import styled from 'styled-components';
import { observer } from 'mobx-react-lite';
import { getName } from '../utils/l10n';

import { Icon } from '@blueprintjs/core';

import {
  PageTemplate,
  TextStyle,
  Pic,
  TriangleRoundRectangle,
  Texture,
  UploadOne,
  Extend,
  Layers,
} from '@icon-park/react';

import { StoreType } from '../model/store';
import { SectionTab } from './tab-button';

import { TextPanel } from './text-panel';
import { UploadPanel } from './upload-panel';
import { TemplatesPanel } from './templates-panel';
import { PhotosPanel } from './photos-panel';
import { BackgroundPanel } from './background-panel';
import { SizePanel } from './size-panel';
import { LayersPanel } from './layers-panel';
import { Shapes } from './elements-panel';

import { mobileStyle, useMobile } from '../utils/screen';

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

// 模板
export const TemplatesSection: Section = {
  name: 'templates',
  Tab: observer((props) => {
    return (
      <SectionTab {...{ name: getName('sidePanel.templates'), ...props }}>
        <Icon icon={<PageTemplate theme="outline" size="22" strokeWidth={3} />}></Icon>
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <TemplatesPanel store={store}></TemplatesPanel>;
  },
};
// 图片
export const PhotosSection: Section = {
  name: 'photos',
  Tab: observer((props) => {
    return (
      <SectionTab {...{ name: getName('sidePanel.photos'), ...props }}>
        <Icon icon={<Pic theme="outline" size="22" strokeWidth={3} />}></Icon>
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <PhotosPanel store={store}></PhotosPanel>;
  },
};
// 文本
export const TextSection: Section = {
  name: 'text',
  Tab: observer((props) => {
    return (
      <SectionTab {...{ name: getName('sidePanel.text'), ...props }}>
        <Icon icon={<TextStyle theme="outline" size="22" strokeWidth={3} />}></Icon>
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <TextPanel store={store}></TextPanel>;
  },
};
// 上传
export const UploadSection: Section = {
  name: 'upload',
  Tab: observer((props) => {
    return (
      <SectionTab {...{ name: getName('sidePanel.upload'), ...props }}>
        <Icon icon={<UploadOne theme="outline" size="22" strokeWidth={3} />}></Icon>
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <UploadPanel store={store}></UploadPanel>;
  },
};
// 背景
export const BackgroundSection: Section = {
  name: 'background',
  Tab: observer((props) => {
    return (
      <SectionTab {...{ name: getName('sidePanel.background'), ...props }}>
        <Icon icon={<Texture theme="outline" size="22" strokeWidth={3} />}></Icon>
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <BackgroundPanel store={store}></BackgroundPanel>;
  },
};
// 尺寸
export const SizeSection: Section = {
  name: 'size',
  Tab: observer((props) => {
    return (
      <SectionTab {...{ name: getName('sidePanel.resize'), ...props }}>
        <Icon icon={<Extend theme="outline" size="22" strokeWidth={3} />}></Icon>
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <SizePanel store={store}></SizePanel>;
  },
};
// 图层
export const LayersSection: Section = {
  name: 'layers',
  Tab: observer((props) => {
    return (
      <SectionTab {...{ name: getName('sidePanel.layers'), ...props }}>
        <Icon icon={<Layers theme="outline" size="22" strokeWidth={3} />}></Icon>
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <LayersPanel store={store}></LayersPanel>;
  },
};
// 形状
export const ShapesPanel = ({ store }) => {
  return <Shapes store={store} />;
};
export const ShapesSection: Section = {
  name: 'shapes',
  Tab: observer((props) => (
    <SectionTab name={getName('sidePanel.shapes')} {...props}>
      <Icon icon={<TriangleRoundRectangle theme="outline" size="22" strokeWidth={3} />}></Icon>
    </SectionTab>
  )),
  Panel: ShapesPanel,
};

export const DEFAULT_SECTIONS = [
  TemplatesSection,
  TextSection,
  PhotosSection,
  ShapesSection,
  BackgroundSection,
  UploadSection,
  SizeSection,
  LayersSection,
];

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

const TabsWrap = styled.div`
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

const TabsContainer = styled.div`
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
      bottom: 72px;
      z-index: 100;
      height: 50vh !important;
      width: 100%;
    }
  `)}
`;

const MobileOverlay = styled.div`
  display: none;

  ${mobileStyle(`
    display: block;
    position: absolute;
    bottom: 72px;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.5);
  `)}
`;

const HideButtonContainer = styled.div`
  position: absolute;
  right: 0;
  top: 50%;
  transform: translate(100%, -50%);
  z-index: 10;
  .bp5-dark & {
    right: 1px;
  }

  ${mobileStyle(`
    display: none;
  `)}
`;

const HideBtn = styled.button`
  justify-content: center;
  display: grid;
  position: relative;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  height: 100%;
  margin: 0;
  outline: none;
  padding: 0;
  text-transform: inherit;
  -webkit-user-select: none;
  -moz-user-select: none;
  user-select: none;
  width: 100%;

  & .stroke {
    stroke: rgba(17, 20, 24, 0.3);
    fill: none;
  }

  & .fill {
    fill: white;
  }

  .bp5-dark & .fill {
    fill: #252a31;
  }

  .bp5-dark & .stroke {
    stroke: none;
  }
`;

const HideBtnIcon = styled.div`
  position: absolute;
  align-self: center;
`;

const HideButton = ({ onClick }) => {
  return (
    <HideButtonContainer onClick={onClick}>
      <div>
        <HideBtn>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 96" width="13" height="96" fill="none">
            <path d="M0,0 h1 c0,20,12,12,12,32 v32 c0,20,-12,12,-12,32 H0 z" className="fill"></path>
            <path d="M0.5,0 c0,20,12,12,12,32 v32 c0,20,-12,12,-12,32" className="stroke"></path>
          </svg>
          <HideBtnIcon>
            <span className="w-3 h-3 text-block inline-flex items-center box-border dark:text-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.25"
                  d="M7 3.17 4.88 5.3a1 1 0 0 0 0 1.42L7 8.83"
                ></path>
              </svg>
            </span>
          </HideBtnIcon>
        </HideBtn>
      </div>
    </HideButtonContainer>
  );
};

const useOnFirstRender = (callback) => {
  const isFirst = useRef(true);
  if (isFirst.current) {
    isFirst.current = false;
    callback();
  }
};

interface SidePanelProps {
  store: StoreType;
  sections?: Section[];
  defaultSection?: string;
}
export const SidePanel = observer(({ sections, store, defaultSection }: SidePanelProps) => {
  useOnFirstRender(() => {
    store.openSidePanel(defaultSection || 'templates');
  });
  const tabsWrapRef = useRef(null);

  const renderSections = sections || DEFAULT_SECTIONS;
  const currentSection = renderSections.find((item) => {
    return item.name === store.openedSidePanel;
  });
  const RenderPanel = currentSection?.Panel;

  const isMobileView = useMobile();
  useLayoutEffect(() => {
    if (isMobileView) {
      store.openSidePanel('');
    } else {
      store.openSidePanel(defaultSection || 'templates');
    }
  }, [isMobileView]);

  return (
    <SidePanelContainer className={`bp5-navbar tdesign-side-panel ${store.openedSidePanel ? '' : 'collapsed'}`}>
      <TabsWrap ref={tabsWrapRef} className="tdesign-side-tabs-container">
        <TabsContainer className="tdesign-side-tabs-inner">
          {renderSections.map(({ name, Tab }) => {
            return (
              <Tab
                key={name}
                onClick={() => {
                  if (name === store.openedSidePanel) {
                    store.openSidePanel('');
                  } else {
                    store.openSidePanel(name);
                  }
                }}
                active={name === store.openedSidePanel}
              ></Tab>
            );
          })}
        </TabsContainer>
      </TabsWrap>
      {RenderPanel && (
        <PanelContainer
          className="bp5-navbar tdesign-panel-container"
          onClick={(e) => {
            const a = (e.target as HTMLElement).closest('.tdesign-close-panel');
            const n = (e.target as HTMLElement).closest('.polotno-mobile');
            // a && (isMobileView || n) && store.openSidePanel('');
            if (a && (isMobileView || n)) {
              store.openSidePanel('');
            }
          }}
        >
          <RenderPanel store={store}></RenderPanel>
        </PanelContainer>
      )}
      {store.openedSidePanel && <MobileOverlay onClick={() => store.openSidePanel('')} />}
      {store.openedSidePanel && (
        <HideButton
          onClick={() => {
            store.openSidePanel('');
          }}
        ></HideButton>
      )}
    </SidePanelContainer>
  );
});

export default SidePanel;
