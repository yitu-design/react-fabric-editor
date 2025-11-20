import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { SectionTab } from './tab-button';
export { SectionTab } from './tab-button';
import { LayoutTemplate, TypeOutline, Image, Shapes, Upload } from 'lucide-react';
import { clsx } from 'clsx';
import { useMobile, mobileStyle } from '../utils/screen';

import { TemplatesPanel } from './templates-panel';
import { TextPanel } from './text-panel';
import { PhotosPanel } from './photos-panel';
import { ShapesPanel } from './shapes-panel';
import { UploadPanel } from './upload-panel';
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
  sections?: Section[];
  defaultSection?: string;
}

const SidePanelContainer = styled.div`
  display: flex;
  height: 100% !important;
  padding: 0px !important;
  position: relative;

  &.bp5-navbar {
    box-shadow: none;
  }
`;

const SideTabsContainer = styled.div`
  @media screen and (min-width: 501px) {
    overflow-y: auto;
    overflow-x: hidden;
    min-width: 72px;
  }
`;

const SideTabsInner = styled.div`
  display: flex;
  flex-direction: column;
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
`;

// 移动端的遮罩层
const MaskContainer = styled.div`
  display: none;
  ${mobileStyle(`
    position: absolute;
    bottom: 72px;
    display: block;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.05);
  `)}
`;

export const TemplatesSection: Section = {
  name: 'templates',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: 'templates', ...props }}>
        <LayoutTemplate style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <TemplatesPanel store={store} />;
  },
};
const TextSection: Section = {
  name: 'text',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: 'text', ...props }}>
        <TypeOutline style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <TextPanel store={store} />;
  },
};
const PhotosSection: Section = {
  name: 'photos',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: 'photos', ...props }}>
        <Image style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <PhotosPanel store={store} />;
  },
};
const ShapesSection: Section = {
  name: 'shapes',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: 'shapes', ...props }}>
        <Shapes style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <ShapesPanel store={store} />;
  },
};
const UploadSection: Section = {
  name: 'upload',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: 'upload', ...props }}>
        <Upload style={{ display: 'inline-block' }} size={20} />
      </SectionTab>
    );
  }),
  Panel: ({ store }) => {
    return <UploadPanel store={store} />;
  },
};

const DEFAULT_SECTIONS: Section[] = [TemplatesSection, TextSection, PhotosSection, ShapesSection, UploadSection];

export const SidePanel: React.FC<SidePanelProps> = observer(({ store, sections }: { store: StoreType; sections?: Section[] }) => {
  const tabsRef = useRef<HTMLDivElement>(null);
  const isMobile = useMobile();

  const defaultSections = [...(sections || DEFAULT_SECTIONS)];

  const renderSections = defaultSections.filter(item => {
    return item.visibleInList !== false;
  });
  const Panel = renderSections.find(item => {
    return item.name === store.openedSidePanel;
  })?.Panel;

  return (
    <SidePanelContainer className={`bp5-navbar design-side-panel ${store.openedSidePanel ? '' : 'collapsed'}`}>
      <SideTabsContainer className="design-side-tabs-container border-r-1 border-gray-200 dark:border-gray-800" ref={tabsRef}>
        <SideTabsInner className="design-side-tabs-inner">
          {renderSections.map(({ name, Tab }) => {
            return (
              <Tab
                key={name}
                {...{
                  name: name,
                  onClick: () => {
                    if (name === store.openedSidePanel) {
                      store.openSidePanel('');
                    } else {
                      store.openSidePanel(name);
                    }
                  },
                  active: store.openedSidePanel === name,
                }}
              />
            );
          })}
        </SideTabsInner>
      </SideTabsContainer>
      {Panel && (
        <PanelContainer
          className={clsx('bp5-navbar design-panel-container', 'border-r-1 border-gray-200 dark:border-gray-800')}
          onClick={e => {
            const closePanel = (e.target as HTMLElement).closest('.design-close-panel');
            const mobile = (e.target as HTMLElement).closest('.design-mobile');
            closePanel && (isMobile || mobile) && store.openSidePanel('');
          }}
        >
          <Panel store={store} />
        </PanelContainer>
      )}
      {store.openedSidePanel && <MaskContainer onClick={() => store.openSidePanel('')} />}
    </SidePanelContainer>
  );
});

export default SidePanel;
