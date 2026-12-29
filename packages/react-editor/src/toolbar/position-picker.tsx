import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { getElementBounds, resizeFromTopLeft } from '@ydesign/core/headless';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

type NumericInputDelayedProps = Omit<ComponentProps<typeof Input>, 'onChange' | 'value'> & {
  value: number;
  onChange: (value: number) => void;
};

/** 失焦或回车再提交，避免输入中间态打断画布。 */
const NumericInputDelayed = ({ value, onChange, min = 0, ...props }: NumericInputDelayedProps) => {
  const [val, setVal] = useState(String(value));
  const valRef = useRef(String(value));
  valRef.current = val;

  useEffect(() => {
    setVal(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number.parseFloat(valRef.current);
    if (!Number.isFinite(parsed)) {
      setVal(String(value));
      return;
    }
    const next = Math.max(Number(min), parsed);
    setVal(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <Input
      {...props}
      type="number"
      min={min}
      value={val}
      onChange={event => setVal(event.currentTarget.value)}
      onBlur={commit}
      onKeyDown={event => {
        if (event.key === 'Enter') commit();
      }}
    />
  );
};

const SizeField = ({
  label,
  ariaLabel,
  value,
  min,
  disabled,
  onCommit,
}: {
  label: string;
  ariaLabel?: string;
  value: number;
  min?: number;
  disabled?: boolean;
  onCommit: (value: number) => void;
}) => (
  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
    <span className="w-3 shrink-0">{label}</span>
    <NumericInputDelayed
      value={value}
      min={min}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      step={1}
      className="h-8 text-sm text-foreground tabular-nums"
      onChange={onCommit}
    />
  </label>
);

function roundDisplay(value: number) {
  return Math.round(value * 100) / 100;
}

export const PositionPicker = observer(({ store }: { store: StoreType }) => {
  const { elements, selectionIds } = useSelection(store);
  const { children } = useActivePage(store);
  const { commands } = store.editor;
  const unlocked = elements.filter(element => !element.locked);
  const unlockedCount = unlocked.length;
  const selectedIds = new Set(selectionIds);
  // 图层自下而上排列；多选时只要存在一处可越过的相邻非选中图层即可移动。
  const canMoveLayer = (step: 1 | -1) =>
    children.some((element, index) => {
      const neighbor = children[index + step];
      return selectedIds.has(element.id) && neighbor && !selectedIds.has(neighbor.id);
    });
  const canMoveUp = canMoveLayer(1);
  const canMoveDown = canMoveLayer(-1);

  // 单选叶子：直接读写模型 x/y/w/h；多选或组：用包围盒，仅支持平移。
  const single = unlocked.length === 1 && unlocked[0].type !== 'group' ? unlocked[0] : null;
  const box = single
    ? { x: single.x, y: single.y, width: single.width, height: single.height }
    : unlocked.length > 0
      ? (() => {
          const bounds = unlocked.map(getElementBounds);
          const minX = Math.min(...bounds.map(b => b.minX));
          const minY = Math.min(...bounds.map(b => b.minY));
          return {
            x: minX,
            y: minY,
            width: Math.max(...bounds.map(b => b.maxX)) - minX,
            height: Math.max(...bounds.map(b => b.maxY)) - minY,
          };
        })()
      : null;
  const canMoveBox = unlockedCount > 0;
  const canResizeBox = Boolean(single);

  const commitX = (next: number) => {
    if (!box || !canMoveBox) return;
    commands.moveSelection(next - box.x, 0);
  };
  const commitY = (next: number) => {
    if (!box || !canMoveBox) return;
    commands.moveSelection(0, next - box.y);
  };
  const commitWidth = (next: number) => {
    if (!single || next <= 0) return;
    commands.updateElement(single.id, resizeFromTopLeft(single, next, single.height));
  };
  const commitHeight = (next: number) => {
    if (!single || next <= 0) return;
    commands.updateElement(single.id, resizeFromTopLeft(single, single.width, next));
  };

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
        {box && (
          <div className="mt-2 grid grid-cols-2 gap-2 px-1 pb-1">
            <SizeField
              label={translate('toolbar.widthShort')}
              ariaLabel={translate('sidePanel.width')}
              value={roundDisplay(box.width)}
              min={1}
              disabled={!canResizeBox}
              onCommit={commitWidth}
            />
            <SizeField
              label={translate('toolbar.heightShort')}
              ariaLabel={translate('sidePanel.height')}
              value={roundDisplay(box.height)}
              min={1}
              disabled={!canResizeBox}
              onCommit={commitHeight}
            />
            <SizeField label="X" value={roundDisplay(box.x)} min={Number.NEGATIVE_INFINITY} disabled={!canMoveBox} onCommit={commitX} />
            <SizeField label="Y" value={roundDisplay(box.y)} min={Number.NEGATIVE_INFINITY} disabled={!canMoveBox} onCommit={commitY} />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
});
