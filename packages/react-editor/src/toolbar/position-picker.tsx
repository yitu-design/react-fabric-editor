import type { ReactNode } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { observer } from 'mobx-react-lite';
import { StoreType } from '@/model/store';
import {
  Layers,
  ChevronUp,
  ChevronsUp,
  ChevronDown,
  ChevronsDown,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignVerticalSpaceAround,
  AlignHorizontalSpaceAround,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';
import { useCanvasSelection } from '@/canvas-view';

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center gap-2 py-1">
    <Separator className="flex-1" />
    <span className="text-xs font-medium text-muted-foreground">{children}</span>
    <Separator className="flex-1" />
  </div>
);

const ActionButton = ({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) => {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="w-full justify-start gap-2"
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      <span className="truncate text-left text-xs">{label}</span>
    </Button>
  );
};

export const PositionPicker = observer(({ store }: { store: StoreType }) => {
  const selection = useCanvasSelection();
  const hasSelection = selection.length > 0;
  const selectedIds = selection.map(item => item.id);
  const allLocked = selection.every(item => item.locked);
  const isMultiLocked = !allLocked && selection.length > 1;

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          buttonVariants({
            variant: 'ghost',
            className: 'gap-1.5',
          })
        )}
        disabled={!hasSelection}
        aria-label={translate('toolbar.position')}
      >
        <Layers size={16} />
        {translate('toolbar.position')}
      </PopoverTrigger>
      <PopoverContent side="bottom" align="center" className="w-[280px] p-2">
        <SectionTitle>{translate('toolbar.layering')}</SectionTitle>
        <div className="grid grid-cols-2 gap-x-1">
          <div className="flex flex-col">
            <ActionButton
              icon={<ChevronUp size={16} />}
              label={translate('toolbar.up')}
              disabled={!store.canMoveElementsUp(selectedIds)}
              onClick={() => store.moveElementsUp(selectedIds)}
            />
            <ActionButton
              icon={<ChevronsUp size={16} />}
              label={translate('toolbar.toForward')}
              disabled={!store.canMoveElementsTop(selectedIds)}
              onClick={() => store.moveElementsTop(selectedIds)}
            />
          </div>
          <div className="flex flex-col">
            <ActionButton
              icon={<ChevronDown size={16} />}
              label={translate('toolbar.down')}
              disabled={!store.canMoveElementsDown(selectedIds)}
              onClick={() => store.moveElementsDown(selectedIds)}
            />
            <ActionButton
              icon={<ChevronsDown size={16} />}
              label={translate('toolbar.toBottom')}
              disabled={!store.canMoveElementsBottom(selectedIds)}
              onClick={() => store.moveElementsBottom(selectedIds)}
            />
          </div>
        </div>
        {!allLocked && (
          <>
            <SectionTitle>{translate('toolbar.position')}</SectionTitle>
            <div className="grid grid-cols-2 gap-x-1">
              <div className="flex flex-col">
                <ActionButton
                  icon={<AlignStartVertical size={16} />}
                  label={translate('toolbar.alignLeft')}
                  onClick={() => store.editor?.alignmentHandler.alignLeft()}
                />
                <ActionButton
                  icon={<AlignCenterVertical size={16} />}
                  label={translate('toolbar.alignCenter')}
                  onClick={() => store.editor?.alignmentHandler.alignCenter()}
                />
                <ActionButton
                  icon={<AlignEndVertical size={16} />}
                  label={translate('toolbar.alignRight')}
                  onClick={() => store.editor?.alignmentHandler.alignRight()}
                />
              </div>
              <div className="flex flex-col">
                <ActionButton
                  icon={<AlignStartHorizontal size={16} />}
                  label={translate('toolbar.alignTop')}
                  onClick={() => store.editor?.alignmentHandler.alignTop()}
                />
                <ActionButton
                  icon={<AlignCenterHorizontal size={16} />}
                  label={translate('toolbar.alignMiddle')}
                  onClick={() => store.editor?.alignmentHandler.alignMiddle()}
                />
                <ActionButton
                  icon={<AlignEndHorizontal size={16} />}
                  label={translate('toolbar.alignBottom')}
                  onClick={() => store.editor?.alignmentHandler.alignBottom()}
                />
              </div>
            </div>
          </>
        )}
        {isMultiLocked && (
          <>
            <SectionTitle>{translate('toolbar.spaceEvenly')}</SectionTitle>
            <div className="grid grid-cols-2 gap-x-1">
              <ActionButton
                icon={<AlignVerticalSpaceAround size={16} />}
                label={translate('toolbar.verticalDistribution')}
                onClick={() => store.editor?.alignmentHandler.yequation()}
              />
              <ActionButton
                icon={<AlignHorizontalSpaceAround size={16} />}
                label={translate('toolbar.horizontalDistribution')}
                onClick={() => store.editor?.alignmentHandler.xequation()}
              />
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
});
