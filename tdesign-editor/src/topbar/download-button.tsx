/**
 * 需要注册才可用的下载组件
 */
import React, { useState } from 'react';
import { Button, Popover, Position, Menu, HTMLSelect, Slider } from '@blueprintjs/core';
import { Import } from '@blueprintjs/icons';
import { getName } from '../utils/l10n';
import { StoreType } from '../model/store';
import { downloadFile } from '../utils/download';

export const DownloadButton = ({ store }: { store: StoreType }) => {
  const [saving, setSaving] = useState(false);
  const [quality, setQuality] = useState(1);
  const [type, setType] = useState('json');
  const [progress, setProgress] = useState(0);

  const maxQuality = type === 'mp4' ? 1 : 300 / 72;

  return (
    <Popover
      content={
        <Menu style={{ width: 285, padding: 10 }}>
          <li className="bp5-menu-header">
            <h6 className="bp5-heading">格式</h6>
          </li>
          <HTMLSelect
            fill
            onChange={(e) => {
              setType(e.target.value);
              setQuality(1);
            }}
            value={type}
          >
            <option value="json">JSON</option>
          </HTMLSelect>

          {type !== 'json' && (
            <>
              <li className="bp5-menu-header">
                <h6 className="bp5-heading">Quality</h6>
              </li>
            </>
          )}
          {type === 'json' && (
            <>
              <div style={{ padding: '10px', opacity: 0.8 }}>
                JSON format is used for saving and loading projects. You can save your project to a file and load it
                later via "File" {'->'} "Open" menu.
              </div>
            </>
          )}
          <Button
            fill
            intent="primary"
            loading={saving}
            onClick={async () => {
              setSaving(true);
              try {
                if (type === 'json') {
                  const json = store.toJSON();

                  const url =
                    'data:text/json;base64,' + window.btoa(unescape(encodeURIComponent(JSON.stringify(json))));

                  downloadFile(url, 'yitu.json');
                }
              } catch (error) {
                // throw into global error handler for reporting
                setTimeout(() => {
                  throw error;
                });
                alert('Something went wrong. Please try again.');
              }
              setSaving(false);
            }}
          >
            {getName('toolbar.download') + ' ' + type.toUpperCase()}
          </Button>
        </Menu>
      }
      position={Position.BOTTOM_RIGHT}
    >
      <Button
        icon={<Import />}
        text={getName('toolbar.download')}
        intent="primary"
        onClick={() => {
          setQuality(1);
        }}
        style={{ width: 155 }}
      />
    </Popover>
  );
};
