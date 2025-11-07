import { observer } from 'mobx-react-lite';
import type { StoreType } from '../model/store';
import styled from 'styled-components';

const Container = styled.div`
  position: relative;
  height: 0px;
`;

const ContainerInner = styled.div`
  position: absolute;
  bottom: 5px;
  width: auto;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 5px;
  overflow: hidden;
  box-shadow: 0 0 4px lightgrey;
`;

const ZoomButtons = observer(({ store }: { store: StoreType }) => {
  console.log('store ---> ', store);
  return (
    <Container>
      <ContainerInner>123</ContainerInner>
    </Container>
  );
});

export default ZoomButtons;
