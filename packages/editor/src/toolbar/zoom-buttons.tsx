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

export const ZoomGroup = observer(({ store }: { store: StoreType }) => {
  return (
    <div className="flex gap-2">
      <button onClick={() => store.editor?.zoomHandlers.zoomOut()} className="cursor-pointer">
        缩小
      </button>
      <div>{Math.round(100 * store.scale)}%</div>
      <button onClick={() => store.editor?.zoomHandlers.zoomIn()} className="cursor-pointer">
        放大
      </button>
    </div>
  );
});

export const ZoomButtons = ({ store }: { store: StoreType }) => {
  return (
    <Container>
      <ContainerInner>
        <div style={{ height: '35px', padding: '0 5px' }} className="bg-mint-500">
          <ZoomGroup store={store} />
        </div>
      </ContainerInner>
    </Container>
  );
};

export default ZoomButtons;
