import { observer } from 'mobx-react-lite';
import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { Button } from '@/components/ui/button';

const Container = styled.div`
  position: relative;
  height: 0px;
`;

const ContainerInner = styled.div`
  position: absolute;
  bottom: 10px;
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
      <Button size="sm" variant="outline" onClick={() => store.editor?.zoomHandlers.zoomOut()}>
        缩小
      </Button>
      <div>{Math.round(100 * store.scale)}%</div>
      <Button size="sm" variant="outline" onClick={() => store.editor?.zoomHandlers.zoomIn()}>
        放大
      </Button>
    </div>
  );
});

export const ZoomButtons = ({ store }: { store: StoreType }) => {
  return (
    <Container>
      <ContainerInner>
        <div style={{}}>
          <ZoomGroup store={store} />
        </div>
      </ContainerInner>
    </Container>
  );
};

export default ZoomButtons;
