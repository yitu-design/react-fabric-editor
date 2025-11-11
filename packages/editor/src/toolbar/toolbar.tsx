import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { Button } from '@/components/ui/button';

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

export const Toolbar = ({ store }: { store: StoreType }) => {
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
