import React from 'react';
import { Popover, Button, Position, Menu, MenuDivider, MenuItem } from '@blueprintjs/core';
import {
  ChevronUp,
  DoubleChevronUp,
  ChevronDown,
  DoubleChevronDown,
  AlignmentLeft,
  AlignmentVerticalCenter,
  AlignmentRight,
  AlignmentTop,
  AlignmentHorizontalCenter,
  AlignmentBottom,
  VerticalDistribution,
  HorizontalDistribution,
} from '@blueprintjs/icons';
import { Layers } from '@icon-park/react';
import { getName } from '../utils/l10n';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';

export const PositionPicker = observer(({ store }: { store: StoreType }) => {
  const i = store.selectedElements.length > 0,
    a = store.selectedElementsIds,
    c = store.selectedElements.every((e) => !e.lockMovementX),
    r = c && store.selectedElements.length > 1;

  return (
    <Popover
      position={Position.BOTTOM}
      content={
        <Menu style={{ width: 280, padding: 13 }}>
          {/* 图层 */}
          <MenuDivider title={getName('toolbar.layering')}></MenuDivider>
          <div style={{ display: 'flex' }}>
            <div style={{ width: '50%' }}>
              <MenuItem
                shouldDismissPopover={false}
                icon={<ChevronUp />}
                text={getName('toolbar.up')}
                disabled={!store.canMoveElementsUp(a)}
                onClick={() => {
                  store.moveElementsUp(a);
                }}
              ></MenuItem>
              <MenuItem
                shouldDismissPopover={false}
                icon={<DoubleChevronUp />}
                text={getName('toolbar.toForward')}
                disabled={!store.canMoveElementsTop(a)}
                onClick={() => {
                  store.moveElementsTop(a);
                }}
              ></MenuItem>
            </div>
            <div style={{ width: '50%' }}>
              <MenuItem
                shouldDismissPopover={false}
                icon={<ChevronDown />}
                text={getName('toolbar.down')}
                disabled={!store.canMoveElementsDown(a)}
                onClick={() => {
                  store.moveElementsDown(a);
                }}
              ></MenuItem>
              <MenuItem
                shouldDismissPopover={false}
                icon={<DoubleChevronDown />}
                text={getName('toolbar.toBottom')}
                disabled={!store.canMoveElementsBottom(a)}
                onClick={() => {
                  store.moveElementsBottom(a);
                }}
              ></MenuItem>
            </div>
          </div>
          {/* 位置 */}
          {c && (
            <>
              <MenuDivider title={getName('toolbar.position')}></MenuDivider>
              <div style={{ display: 'flex' }}>
                <div style={{ width: '50%' }}>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<AlignmentLeft />}
                    text={getName('toolbar.alignLeft')}
                    onClick={() => {
                      store.left();
                    }}
                  ></MenuItem>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<AlignmentVerticalCenter />}
                    text={getName('toolbar.alignMiddle')}
                    onClick={() => {
                      store.ycenter();
                    }}
                  ></MenuItem>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<AlignmentRight />}
                    text={getName('toolbar.alignRight')}
                    onClick={() => {
                      store.right();
                    }}
                  ></MenuItem>
                </div>
                <div style={{ width: '50%' }}>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<AlignmentTop />}
                    text={getName('toolbar.alignTop')}
                    onClick={() => {
                      store.top();
                    }}
                  ></MenuItem>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<AlignmentHorizontalCenter />}
                    text={getName('toolbar.alignCenter')}
                    onClick={() => {
                      store.xcenter();
                    }}
                  ></MenuItem>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<AlignmentBottom />}
                    text={getName('toolbar.alignBottom')}
                    onClick={() => {
                      store.bottom();
                    }}
                  ></MenuItem>
                </div>
              </div>
            </>
          )}
          {/* 对齐 */}
          {r && (
            <>
              <MenuDivider title={getName('toolbar.spaceEvenly')}></MenuDivider>
              <div style={{ display: 'flex' }}>
                <div style={{ width: '50%' }}>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<VerticalDistribution />}
                    text={getName('toolbar.verticalDistribution')}
                    onClick={() => {
                      store.xequation();
                    }}
                  ></MenuItem>
                </div>
                <div style={{ width: '50%' }}>
                  <MenuItem
                    shouldDismissPopover={false}
                    icon={<HorizontalDistribution />}
                    text={getName('toolbar.horizontalDistribution')}
                    onClick={() => {
                      store.yequation();
                    }}
                  ></MenuItem>
                </div>
              </div>
            </>
          )}
        </Menu>
      }
      disabled={!i}
    >
      <Button
        icon={<Layers theme="filled" size="20" className="bp5-icon" />}
        variant="minimal"
        text={getName('toolbar.position')}
        disabled={!i}
      ></Button>
    </Popover>
  );
});
