import styled from 'styled-components';
import { observer } from 'mobx-react-lite';
import type { StoreType } from '@/model/store';

const NavbarContainer = styled('div')`
  white-space: nowrap;
  height: 50px;
  padding: 0 15px;
  position: relative;
  width: 100%;
  z-index: 10;

  @media screen and (max-width: 500px) {
    overflow-x: auto;
    overflow-y: hidden;
    max-width: 100vw;
  }
`;

const NavInner = styled('div')`
  @media screen and (max-width: 500px) {
    display: flex;
  }
`;

export const Topbar = observer(({ store }: { store: StoreType }) => {
  console.log(store);
  return (
    <NavbarContainer className="topbar border-b-1 border-b-gray-200">
      <NavInner></NavInner>
    </NavbarContainer>
  );
});
