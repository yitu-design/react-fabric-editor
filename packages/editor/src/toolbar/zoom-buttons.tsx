import { observer } from 'mobx-react-lite';
import type { StoreType } from '../model/store';
import styled from 'styled-components';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { ZoomOut, ZoomIn, Shrink, Expand } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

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
`;

const SCALE_VARIATIONS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3];
const MAX_SCALE = SCALE_VARIATIONS[SCALE_VARIATIONS.length - 1];
const MIN_SCALE = SCALE_VARIATIONS[0];

export const ZoomGroup = observer(({ store }: { store: StoreType }) => {
  const maxScale = Math.max(MAX_SCALE, store.scaleToFit);
  const minScale = Math.min(MIN_SCALE, store.scaleToFit);
  const isMax = store.scale < maxScale;
  const isMin = store.scale > minScale;
  return (
    <ButtonGroup>
      <ButtonGroup>
        <Button size="icon-sm" variant="outline" onClick={() => store.editor?.zoomHandlers.zoomOut()} disabled={!isMin}>
          <ZoomOut />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline" className="min-w-[65px]" aria-label="More Options">
              {Math.round(100 * store.scale)}%
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center">
            {SCALE_VARIATIONS.map(item => {
              return (
                <DropdownMenuItem
                  key={item}
                  onClick={() => {
                    store.editor?.zoomHandlers.zoomToRatio(item);
                  }}
                >
                  {Math.round(100 * item)}%
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button size="icon-sm" variant="outline" onClick={() => store.editor?.zoomHandlers.zoomIn()} disabled={!isMax}>
          <ZoomIn />
        </Button>
      </ButtonGroup>

      <ButtonGroup>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon-sm" aria-label="适合屏幕" onClick={() => store.editor?.workareaHandlers.auto()}>
              <Shrink />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>适合屏幕</p>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon-sm" aria-label="填满屏幕" onClick={() => store.editor?.workareaHandlers.one()}>
              <Expand />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>填满屏幕</p>
          </TooltipContent>
        </Tooltip>
      </ButtonGroup>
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
