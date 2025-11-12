import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { SectionTab } from './tab-button';
import { LayoutTemplate } from 'lucide-react';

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
    min-width: 86px;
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

export const TemplatesSection: Section = {
  name: 'templates',
  Tab: observer((props: SectionTabProps) => {
    return (
      <SectionTab {...{ name: 'templates', ...props }}>
        <LayoutTemplate style={{ display: 'inline-block' }} />
      </SectionTab>
    );
  }),
  Panel: ({}) => {
    return <div>模板面板</div>;
  },
};

const DEFAULT_SECTIONS: Section[] = [TemplatesSection];

export const SidePanel: React.FC<SidePanelProps> = observer(({ store, sections }: { store: StoreType; sections?: Section[] }) => {
  const tabsRef = useRef<HTMLDivElement>(null);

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
        <PanelContainer className="bp5-navbar polotno-panel-container border-r-1 border-gray-200 dark:border-gray-800">
          <Panel store={store} />
        </PanelContainer>
      )}
    </SidePanelContainer>
  );
});

export default SidePanel;
