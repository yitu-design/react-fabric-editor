import { Layers } from 'lucide-react';
import { Popover, Button, Divider } from '@ydesign/ui-react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '@/model/store';
import {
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

import { translate } from '@/utils/l10n';

const menuButtonProps = {
  variant: 'ghost' as const,
  tone: 'neutral' as const,
  size: 'md' as const,
  block: true,
  style: { justifyContent: 'flex-start' as const },
};

export const PositionPicker = observer(({ store }: { store: StoreType }) => {
  const hasSelection = store.selectedElements.length > 0;
  const selectedIds = store.selectedElementsIds;
  const allLocked = store.selectedElements.every(e => e?.locked);
  const isMultiLocked = !allLocked && store.selectedElements.length > 1;

  return (
    <Popover
      trigger="click"
      placement="bottom"
      content={
        <div style={{ width: 280 }}>
          <Divider size="sm">{translate('toolbar.layering')}</Divider>
          <div style={{ display: 'flex' }}>
            <div style={{ width: '50%', display: 'inline-flex', flexDirection: 'column' }}>
              <Button
                {...menuButtonProps}
                iconLeft={<ChevronUp size={16} />}
                disabled={!store.canMoveElementsUp(selectedIds)}
                onClick={() => {
                  store.moveElementsUp(selectedIds);
                }}
              >
                <span className="w-[70px] text-left text-xs">{translate('toolbar.up')}</span>
              </Button>
              <Button
                {...menuButtonProps}
                iconLeft={<ChevronsUp size={16} />}
                disabled={!store.canMoveElementsTop(selectedIds)}
                onClick={() => {
                  store.moveElementsTop(selectedIds);
                }}
              >
                <span className="w-[70px] text-left text-xs">{translate('toolbar.toForward')}</span>
              </Button>
            </div>
            <div style={{ width: '50%', display: 'inline-flex', flexDirection: 'column' }}>
              <Button
                {...menuButtonProps}
                iconLeft={<ChevronDown size={16} />}
                disabled={!store.canMoveElementsDown(selectedIds)}
                onClick={() => {
                  store.moveElementsDown(selectedIds);
                }}
              >
                <span className="w-[70px] text-left text-xs">{translate('toolbar.down')}</span>
              </Button>
              <Button
                {...menuButtonProps}
                iconLeft={<ChevronsDown size={16} />}
                disabled={!store.canMoveElementsBottom(selectedIds)}
                onClick={() => {
                  store.moveElementsBottom(selectedIds);
                }}
              >
                <span className="w-[70px] text-left text-xs">{translate('toolbar.toBottom')}</span>
              </Button>
            </div>
          </div>
          {!allLocked && (
            <>
              <Divider size="sm">{translate('toolbar.position')}</Divider>
              <div style={{ display: 'flex' }}>
                <div style={{ width: '50%', display: 'inline-flex', flexDirection: 'column' }}>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignStartVertical size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignLeft();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignLeft')}</span>
                  </Button>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignCenterVertical size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignCenter();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignCenter')}</span>
                  </Button>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignEndVertical size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignRight();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignRight')}</span>
                  </Button>
                </div>
                <div style={{ width: '50%', display: 'inline-flex', flexDirection: 'column' }}>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignStartHorizontal size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignTop();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignTop')}</span>
                  </Button>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignCenterHorizontal size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignMiddle();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignMiddle')}</span>
                  </Button>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignEndHorizontal size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignBottom();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignBottom')}</span>
                  </Button>
                </div>
              </div>
            </>
          )}
          {isMultiLocked && (
            <>
              <Divider size="sm">{translate('toolbar.spaceEvenly')}</Divider>
              <div style={{ display: 'flex' }}>
                <div style={{ width: '50%', display: 'inline-flex', flexDirection: 'column' }}>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignVerticalSpaceAround size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.yequation();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.verticalDistribution')}</span>
                  </Button>
                </div>
                <div style={{ width: '50%', display: 'inline-flex', flexDirection: 'column' }}>
                  <Button
                    {...menuButtonProps}
                    iconLeft={<AlignHorizontalSpaceAround size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.xequation();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.horizontalDistribution')}</span>
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      }
    >
      <Button variant="ghost" tone="neutral" size="md" iconLeft={<Layers size={16} />} disabled={!hasSelection}>
        {translate('toolbar.position')}
      </Button>
    </Popover>
  );
});
