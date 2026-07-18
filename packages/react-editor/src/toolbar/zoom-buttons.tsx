import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { ZoomOut, ZoomIn, Shrink, Expand } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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

  return (
    <>
      <ButtonGroup>
        <Button variant="outline" size="icon" disabled={!isMin} aria-label="缩小" onClick={() => store.editor?.zoomHandler.zoomIn()}>
          <ZoomOut size={16} />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            className="inline-flex h-8 min-w-16 items-center justify-center border border-input bg-background px-2.5 text-sm font-medium outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="选择缩放比例"
          >
            {Math.round(100 * store.scale)}%
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="center" className="w-24 min-w-24">
            <DropdownMenuGroup>
              {SCALE_VARIATIONS.map(item => (
                <DropdownMenuItem
                  key={item}
                  className="justify-center tabular-nums"
                  onClick={() => {
                    store.editor?.zoomHandler.zoomToRatio(item);
                  }}
                >
                  {Math.round(100 * item)}%
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" size="icon" disabled={!isMax} aria-label="放大" onClick={() => store.editor?.zoomHandler.zoomOut()}>
          <ZoomIn size={16} />
        </Button>
      </ButtonGroup>
      <div className="ml-2.5 inline-flex gap-1">
        <Tooltip>
          <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
            <Button variant="outline" size="icon" aria-label="适合屏幕" onClick={() => store.editor?.workareaHandler.auto()}>
              <Shrink size={16} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">适合屏幕</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
            <Button variant="outline" size="icon" aria-label="实际尺寸（100%）" onClick={() => store.editor?.workareaHandler.one()}>
              <Expand size={16} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">实际尺寸（100%）</TooltipContent>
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
