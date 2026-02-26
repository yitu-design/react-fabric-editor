import { Layers } from 'lucide-react';
import { Popover, Button, Divider } from 'antd';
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

export const PositionPicker = observer(({ store }: { store: StoreType }) => {
  const hasSelection = store.selectedElements.length > 0;
  const selectedIds = store.selectedElementsIds;
  const allLocked = store.selectedElements.every(e => e?.locked);
  const isMultiLocked = !allLocked && store.selectedElements.length > 1;

  return (
    <Popover
      styles={{
        container: {
          padding: '10px 5px',
        },
      }}
      content={
        <div style={{ width: 280 }}>
          <Divider size="small">{translate('toolbar.layering')}</Divider>
          <div style={{ display: 'flex' }}>
            <div style={{ width: '50%' }}>
              <Button
                type="text"
                block
                icon={<ChevronUp size={16} />}
                disabled={!store.canMoveElementsUp(selectedIds)}
                onClick={() => {
                  store.moveElementsUp(selectedIds);
                }}
              >
                <span className="w-[70px] text-left text-xs">{translate('toolbar.up')}</span>
              </Button>
              <Button
                type="text"
                block
                icon={<ChevronsUp size={16} />}
                disabled={!store.canMoveElementsTop(selectedIds)}
                onClick={() => {
                  store.moveElementsTop(selectedIds);
                }}
              >
                <span className="w-[70px] text-left text-xs">{translate('toolbar.toForward')}</span>
              </Button>
            </div>
            <div style={{ width: '50%' }}>
              <Button
                type="text"
                block
                icon={<ChevronDown size={16} />}
                disabled={!store.canMoveElementsDown(selectedIds)}
                onClick={() => {
                  store.moveElementsDown(selectedIds);
                }}
              >
                <span className="w-[70px] text-left text-xs">{translate('toolbar.down')}</span>
              </Button>
              <Button
                type="text"
                block
                icon={<ChevronsDown size={16} />}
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
              <Divider size="small">{translate('toolbar.position')}</Divider>
              <div style={{ display: 'flex' }}>
                <div style={{ width: '50%' }}>
                  <Button
                    type="text"
                    block
                    icon={<AlignStartVertical size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignLeft();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignLeft')}</span>
                  </Button>
                  <Button
                    type="text"
                    block
                    icon={<AlignCenterVertical size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignCenter();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignCenter')}</span>
                  </Button>
                  <Button
                    type="text"
                    block
                    icon={<AlignEndVertical size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignRight();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignRight')}</span>
                  </Button>
                </div>
                <div style={{ width: '50%' }}>
                  <Button
                    type="text"
                    block
                    icon={<AlignStartHorizontal size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignTop();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignTop')}</span>
                  </Button>
                  <Button
                    type="text"
                    block
                    icon={<AlignCenterHorizontal size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.alignMiddle();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.alignMiddle')}</span>
                  </Button>
                  <Button
                    type="text"
                    block
                    icon={<AlignEndHorizontal size={16} />}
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
              <Divider size="small">{translate('toolbar.spaceEvenly')}</Divider>
              <div style={{ display: 'flex' }}>
                <div style={{ width: '50%' }}>
                  <Button
                    type="text"
                    block
                    icon={<AlignVerticalSpaceAround size={16} />}
                    onClick={() => {
                      store.editor?.alignmentHandler.yequation();
                    }}
                  >
                    <span className="w-[70px] text-left text-xs">{translate('toolbar.verticalDistribution')}</span>
                  </Button>
                </div>
                <div style={{ width: '50%' }}>
                  <Button
                    type="text"
                    block
                    icon={<AlignHorizontalSpaceAround size={16} />}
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
      trigger="click"
      placement="bottom"
    >
      <Button type="text" disabled={!hasSelection} styles={{ root: { padding: '0 7px' } }}>
        <Layers size={16} />
        {translate('toolbar.position')}
      </Button>
    </Popover>
  );
});
