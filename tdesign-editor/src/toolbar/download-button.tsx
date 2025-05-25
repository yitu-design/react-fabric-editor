import { Position, Menu, MenuItem } from '@blueprintjs/core';
import React, { useState } from 'react';
import { Media, Document } from '@blueprintjs/icons';
import { getName } from '../utils/l10n';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { Button, Popover } from 'antd';
import { Download } from '@icon-park/react';

export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  const [loading, setLoading] = useState(false);

  return (
    <Popover
      placement="bottom"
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
              alert('在玩命开发中...');
            }}
          ></MenuItem>
        </Menu>
      }
    >
      <Button type="primary" loading={loading} style={{ width: 155 }} icon={<Download theme="outline" size="18" />}>
        {getName('toolbar.download')}
      </Button>
    </Popover>
  );
});
