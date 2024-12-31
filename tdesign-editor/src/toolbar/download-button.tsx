import { Popover, Button, Position, Menu, MenuItem } from '@blueprintjs/core';
import React, { useState } from 'react';
import { Import, Media, Document } from '@blueprintjs/icons';
import { getName } from '../utils/l10n';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';

export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  const [loading, setLoading] = useState(false);
  return (
    <Popover
      position={Position.BOTTOM}
      content={
        <Menu style={{ padding: 8 }}>
          <MenuItem
            icon={<Media />}
            text={getName('toolbar.saveAsImage')}
            onClick={() => {
              store.saveAsImage();
            }}
          ></MenuItem>
          <MenuItem
            icon={<Document />}
            text={getName('toolbar.saveAsPDF')}
            onClick={() => {
              console.log('在发开中');
              alert('在玩命开发中...');
            }}
          ></MenuItem>
        </Menu>
      }
    >
      <Button
        intent="primary"
        icon={<Import />}
        text={getName('toolbar.download')}
        // minimal={true}
        loading={loading}
        style={{ width: 120 }}
      ></Button>
    </Popover>
  );
});
