import type { ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import type { StoreType } from '../model/store';
import { useActivePage, useSelection } from '../hooks';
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
  const { elements, selectionIds } = useSelection(store);
  const { children } = useActivePage(store);
  const { commands } = store.editor;
  const unlockedCount = elements.filter(element => !element.locked).length;
  const selectedIds = new Set(selectionIds);
  // 图层自下而上排列；多选时只要存在一处可越过的相邻非选中图层即可移动。
  const canMove = (step: 1 | -1) =>
    children.some((element, index) => {
      const neighbor = children[index + step];
      return selectedIds.has(element.id) && neighbor && !selectedIds.has(neighbor.id);
    });
  const canMoveUp = canMove(1);
  const canMoveDown = canMove(-1);

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          buttonVariants({
            variant: 'ghost',
            className: 'gap-1.5',
          })
        )}
        disabled={!elements.length}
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
              disabled={!canMoveUp}
              onClick={() => commands.arrangeSelection('forward')}
            />
            <ActionButton
              icon={<ChevronsUp size={16} />}
              label={translate('toolbar.toForward')}
              disabled={!canMoveUp}
              onClick={() => commands.arrangeSelection('front')}
            />
          </div>
          <div className="flex flex-col">
            <ActionButton
              icon={<ChevronDown size={16} />}
              label={translate('toolbar.down')}
              disabled={!canMoveDown}
              onClick={() => commands.arrangeSelection('backward')}
            />
            <ActionButton
              icon={<ChevronsDown size={16} />}
              label={translate('toolbar.toBottom')}
              disabled={!canMoveDown}
              onClick={() => commands.arrangeSelection('back')}
            />
          </div>
        </div>
        {unlockedCount > 0 && (
          <>
            <SectionTitle>{translate('toolbar.position')}</SectionTitle>
            <div className="grid grid-cols-2 gap-x-1">
              <div className="flex flex-col">
                <ActionButton
                  icon={<AlignStartVertical size={16} />}
                  label={translate('toolbar.alignLeft')}
                  onClick={() => commands.alignSelection('left')}
                />
                <ActionButton
                  icon={<AlignCenterVertical size={16} />}
                  label={translate('toolbar.alignCenter')}
                  onClick={() => commands.alignSelection('center')}
                />
                <ActionButton
                  icon={<AlignEndVertical size={16} />}
                  label={translate('toolbar.alignRight')}
                  onClick={() => commands.alignSelection('right')}
                />
              </div>
              <div className="flex flex-col">
                <ActionButton
                  icon={<AlignStartHorizontal size={16} />}
                  label={translate('toolbar.alignTop')}
                  onClick={() => commands.alignSelection('top')}
                />
                <ActionButton
                  icon={<AlignCenterHorizontal size={16} />}
                  label={translate('toolbar.alignMiddle')}
                  onClick={() => commands.alignSelection('middle')}
                />
                <ActionButton
                  icon={<AlignEndHorizontal size={16} />}
                  label={translate('toolbar.alignBottom')}
                  onClick={() => commands.alignSelection('bottom')}
                />
              </div>
            </div>
          </>
        )}
        {unlockedCount > 0 && elements.length > 1 && (
          <>
            <SectionTitle>{translate('toolbar.spaceEvenly')}</SectionTitle>
            <div className="grid grid-cols-2 gap-x-1">
              <ActionButton
                icon={<AlignVerticalSpaceAround size={16} />}
                label={translate('toolbar.verticalDistribution')}
                disabled={unlockedCount < 3}
                onClick={() => commands.distributeSelection('vertical')}
              />
              <ActionButton
                icon={<AlignHorizontalSpaceAround size={16} />}
                label={translate('toolbar.horizontalDistribution')}
                disabled={unlockedCount < 3}
                onClick={() => commands.distributeSelection('horizontal')}
              />
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
});
