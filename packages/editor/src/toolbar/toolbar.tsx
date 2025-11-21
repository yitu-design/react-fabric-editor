import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { Button } from '@/components/ui/button';

import TextToolbar from './text-toolbar';

const NavbarContainer = styled.div`
  white-space: nowrap;

  height: 50px;
  padding: 0 15px;
  position: relative;
  width: 100%;
  z-index: 10;
`;

const NavInner = styled.div`
  width: 100%;
  height: 100%;
`;

const ComponentsTypes: Record<string, React.FC<any>> = {
  textbox: TextToolbar,
};

export function registerToolbarComponent(type: string, reactComponent: any) {
  ComponentsTypes[type] = reactComponent;
}

type ToolbarProps = {
  store: StoreType;
  downloadButtonEnabled?: boolean;
  components?: any;
};
export const Toolbar = ({ store, downloadButtonEnabled, components = {} }: ToolbarProps) => {
  const oneType = 1 === new Set(store.selectedElements.map(e => e.type)).size;
  console.log('oneType ---> ', oneType);
  console.log('downloadButtonEnabled ---> ', downloadButtonEnabled);
  console.log('components ---> ', components);
  // const isOne = store.selectedElements.length === 1;

  return (
    <NavbarContainer className="bp5-navbar design-toolbar">
      <NavInner>
        <Button
          size="sm"
          onClick={() => {
            store.editor?.objectsHandlers.add();
          }}
        >
          添加文字
        </Button>
      </NavInner>
    </NavbarContainer>
  );
};

export default Toolbar;
