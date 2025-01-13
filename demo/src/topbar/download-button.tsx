import { Button, HTMLSelect, Menu, Popover, Position, Slider } from '@blueprintjs/core';
import { Import } from '@blueprintjs/icons';
import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { StoreType } from 'tdesign-editor/lib/model/store';
import { downloadFile } from 'tdesign-editor/lib/utils/download';
import { getName } from 'tdesign-editor/lib/utils/l10n';

export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  const [saving, setSaving] = useState(false);
  const [quality, setQuality] = useState(1);
  const [type, setType] = useState('png');
  const [multiplier, setMultiplier] = useState(1);

  return (
    <Popover
      position={Position.BOTTOM_RIGHT}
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
            <option value="jpeg">JPEG</option>
            <option value="png">PNG</option>
            <option value="json">JSON</option>
          </HTMLSelect>
          {type !== 'json' && (
            <>
              <li className="bp5-menu-header">
                <h6 className="bp5-heading">尺寸</h6>
              </li>
              <div style={{ padding: 10 }}>
                <Slider
                  value={multiplier}
                  onChange={(multiplier) => {
                    setMultiplier(multiplier);
                  }}
                  stepSize={0.5}
                  labelStepSize={0.5}
                  min={0.5}
                  max={3}
                  showTrackFill={false}
                  handleHtmlProps={{
                    'aria-label': 'custom',
                  }}
                />
              </div>
              <div style={{ opacity: 0.8, paddingBottom: 10 }}>
                尺寸：
                {Math.round(store.width * multiplier)} x {Math.round(store.height * multiplier)} px
              </div>
              <li className="bp5-menu-header">
                <h6 className="bp5-heading">质量</h6>
              </li>
              <div style={{ padding: 10 }}>
                <Slider
                  value={quality}
                  onChange={(quality) => {
                    setQuality(quality);
                  }}
                  stepSize={0.2}
                  labelStepSize={0.2}
                  min={0.2}
                  max={1}
                  showTrackFill={false}
                  handleHtmlProps={{
                    'aria-label': 'custom',
                  }}
                />
              </div>
              <div style={{ opacity: 0.8, paddingBottom: 10 }}>质量：{Math.round(quality * 100)}%</div>
            </>
          )}
          {type === 'json' && (
            <>
              <div style={{ padding: 10, opacity: 0.8 }}>
                JSON format is used for saving and loading projects. You can save your project to a file and load it
                later via &ldquo;File&rdquo; {'->'} &ldquo;Open&rdquo; menu.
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

                  downloadFile(url, 'yitu-template.json');
                } else {
                  // TODO: 下载图片
                  store.saveAsImage({
                    fileName: `yitu-template`,
                    format: type as 'png' | 'jpeg',
                    quality,
                    multiplier,
                  });
                }
              } catch (error) {
                // throw into global error handler for reporting
                setTimeout(() => {
                  throw error;
                });
                alert('Something went wrong. Please try again.');
              } finally {
                setSaving(false);
              }
            }}
          >
            {getName('toolbar.download')} {type.toUpperCase()}
          </Button>
        </Menu>
      }
    >
      <Button icon={<Import />} intent="primary" text={getName('toolbar.download')} style={{ width: 155 }} />
    </Popover>
  );
});
