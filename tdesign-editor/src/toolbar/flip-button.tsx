import React from 'react';
import { Popover, Button, Position, Menu, MenuItem } from '@blueprintjs/core';
import { ArrowsHorizontal, ArrowsVertical } from '@blueprintjs/icons';
import { getName } from '../utils/l10n';
import { StoreType } from '../model/store';

export const FlipButton = ({ element, store }: { element: fabric.Image; store: StoreType }) => {
  return (
    <Popover
      position={Position.BOTTOM}
      content={
        <Menu>
          <MenuItem
            shouldDismissPopover={false}
            icon={<ArrowsHorizontal />}
            text={getName('toolbar.flipHorizontally')}
            onClick={() => {
              store.setElement(element, { flipX: !element.flipX });
            }}
          ></MenuItem>
          <MenuItem
            shouldDismissPopover={false}
            icon={<ArrowsVertical />}
            text={getName('toolbar.flipVertically')}
            onClick={() => {
              store.setElement(element, { flipY: !element.flipY });
            }}
          ></MenuItem>
        </Menu>
      }
    >
      <Button minimal={true} text={getName('toolbar.flip')}></Button>
    </Popover>
  );
};

export default FlipButton;
