import styled from 'styled-components';
import { ZoomOut, ZoomIn, Shrink, Expand } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { mobileStyle } from '@/utils/screen';

import type { StoreType } from '../model/store';
import { useViewport } from '../hooks';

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

export const ZoomGroup = ({ store }: { store: StoreType }) => {
  const { zoom } = useViewport(store);
  const { commands } = store.editor;
  const { min, max } = commands.getZoomRange() as { min: number; max: number };

  return (
    <>
      <ButtonGroup>
        <Button variant="outline" size="icon" disabled={zoom <= min} aria-label="缩小" onClick={() => commands.zoomOut()}>
          <ZoomOut size={16} />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              buttonVariants({
                variant: 'outline',
                className: 'min-w-16 px-2.5 tabular-nums',
              })
            )}
            aria-label="选择缩放比例"
          >
            {Math.round(100 * zoom)}%
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="center" className="w-24 min-w-24">
            <DropdownMenuGroup>
              {SCALE_VARIATIONS.map(item => (
                <DropdownMenuItem
                  key={item}
                  className="justify-center tabular-nums"
                  onClick={() => commands.setZoom(item)}
                >
                  {Math.round(100 * item)}%
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" size="icon" disabled={zoom >= max} aria-label="放大" onClick={() => commands.zoomIn()}>
          <ZoomIn size={16} />
        </Button>
      </ButtonGroup>
      <div className="ml-2.5 inline-flex gap-1">
        <Tooltip>
          <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
            <Button variant="outline" size="icon" aria-label="适合屏幕" onClick={() => commands.zoomToFit()}>
              <Shrink size={16} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">适合屏幕</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
            <Button variant="outline" size="icon" aria-label="实际尺寸（100%）" onClick={() => commands.zoomToActualSize()}>
              <Expand size={16} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">实际尺寸（100%）</TooltipContent>
        </Tooltip>
      </div>
    </>
  );
};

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
