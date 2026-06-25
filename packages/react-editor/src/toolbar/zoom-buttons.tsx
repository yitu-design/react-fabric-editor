import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { ZoomOut, ZoomIn, Shrink, Expand } from 'lucide-react';
import { Button, ButtonGroup, Dropdown, Tooltip, type DropdownMenuItem } from '@ydesign/ui-react';
import { mobileStyle } from '@/utils/screen';

import type { StoreType } from '../model/store';

const Container = styled.div`
  position: relative;
  height: 0px;
  pointer-events: none;
`;

const ContainerInner = styled.div`
  position: absolute;
  bottom: 20px;
  width: auto;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 5px;
  z-index: 10;
  pointer-events: auto;
  display: inline-flex;
  ${mobileStyle('display: none;')}
`;

const SCALE_VARIATIONS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3];
const MAX_SCALE = SCALE_VARIATIONS[SCALE_VARIATIONS.length - 1];
const MIN_SCALE = SCALE_VARIATIONS[0];

export const ZoomGroup = observer(({ store }: { store: StoreType }) => {
  const maxScale = Math.max(MAX_SCALE, store.scaleToFit);
  const minScale = Math.min(MIN_SCALE, store.scaleToFit);
  const isMax = store.scale < maxScale;
  const isMin = store.scale > minScale;

  const items: DropdownMenuItem[] = SCALE_VARIATIONS.map((item, index) => {
    return {
      key: index,
      label: <div style={{ minWidth: 80, textAlign: 'center' }}>{`${Math.round(100 * item)}%`}</div>,
      onClick: () => {
        store.editor?.zoomHandler.zoomToRatio(item);
      },
    };
  });

  return (
    <>
      <ButtonGroup>
        <Button variant="outline" tone="neutral" iconOnly disabled={!isMin} onClick={() => store.editor?.zoomHandler.zoomIn()}>
          <ZoomOut size={16} />
        </Button>
        <Dropdown menu={{ items }} placement="top">
          <Button variant="outline" tone="neutral">
            {Math.round(100 * store.scale)}%
          </Button>
        </Dropdown>
        <Button variant="outline" tone="neutral" iconOnly disabled={!isMax} onClick={() => store.editor?.zoomHandler.zoomOut()}>
          <ZoomIn size={16} />
        </Button>
      </ButtonGroup>
      <div style={{ display: 'inline-flex', gap: 4, marginLeft: 10 }}>
        <Tooltip title="适合屏幕" placement="top">
          <Button variant="outline" tone="neutral" iconOnly onClick={() => store.editor?.workareaHandler.auto()}>
            <Shrink size={16} />
          </Button>
        </Tooltip>
        <Tooltip title="实际尺寸（100%）" placement="top">
          <Button variant="outline" tone="neutral" iconOnly onClick={() => store.editor?.workareaHandler.one()}>
            <Expand size={16} />
          </Button>
        </Tooltip>
      </div>
    </>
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
