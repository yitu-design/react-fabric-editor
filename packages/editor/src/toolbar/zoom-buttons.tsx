import { observer } from 'mobx-react-lite';
import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { ZoomOut, ZoomIn } from 'lucide-react';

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
  /* box-shadow: 0 0 4px lightgrey; */
`;

const SCALE_VARIATIONS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3];
const MAX_SCALE = SCALE_VARIATIONS[SCALE_VARIATIONS.length - 1];
const MIN_SCALE = SCALE_VARIATIONS[0];

export const ZoomGroup = observer(({ store }: { store: StoreType }) => {
  console.log('store.scale ---> ', store.scale);
  const maxScale = Math.max(MAX_SCALE, store.scaleToFit);
  const minScale = Math.min(MIN_SCALE, store.scaleToFit);
  const isMax = store.scale < maxScale;
  const isMin = store.scale > minScale;
  return (
    <ButtonGroup className="">
      <Button size="icon-sm" variant="outline" onClick={() => store.editor?.zoomHandlers.zoomOut()} disabled={!isMin}>
        <ZoomOut />
      </Button>
      <Button size="sm" variant="outline">
        {Math.round(100 * store.scale)}%
      </Button>
      <Button size="icon-sm" variant="outline" onClick={() => store.editor?.zoomHandlers.zoomIn()} disabled={!isMax}>
        <ZoomIn />
      </Button>
    </ButtonGroup>
  );
});

export const ZoomButtons = ({ store }: { store: StoreType }) => {
  return (
    <Container>
      <ContainerInner>
        <ZoomGroup store={store} />
      </ContainerInner>
    </Container>
  );
};

export default ZoomButtons;
