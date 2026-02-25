import type { StoreType } from '../model/store';

import { Button } from 'antd';
import { useRef, useState } from 'react';
import { Plus, Trash } from 'lucide-react';

import { localFileToURL } from '@/utils/file';
import { ImagesGrid } from './images-grid';
import { translate } from '@/utils/l10n';
import { observer } from 'mobx-react-lite';

let uploadFunc = async (e: File) => localFileToURL(e);
export function setUploadFunc(func: any) {
  uploadFunc = func;
}
let assetsList: any[] = [];
function getType(e: File) {
  const { type } = e;
  return type.indexOf('svg') >= 0
    ? 'svg'
    : type.indexOf('gif') >= 0
      ? 'gif'
      : type.indexOf('image') >= 0
        ? 'image'
        : type.indexOf('video') >= 0
          ? 'video'
          : type.indexOf('audio') >= 0
            ? 'audio'
            : 'image';
}
export const UploadPanel = observer(({ store }: { store: StoreType }) => {
  const [list, setList] = useState(assetsList);
  const [loading, setLoading] = useState(!1);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: '45px', paddingTop: '5px' }}>{translate('sidePanel.uploadTip')}</div>
      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="input-file">
          <Button
            loading={loading}
            block
            onClick={() => {
              if (fileRef.current) {
                fileRef.current.click();
              }
            }}
          >
            <Plus size={16} />
            {translate('sidePanel.uploadImage')}
          </Button>
          <input
            type="file"
            ref={fileRef}
            style={{ display: 'none' }}
            onChange={async e => {
              const { target } = e;
              console.log(target);
              setLoading(!0);
              try {
                if (target.files) {
                  for (const file of target.files) {
                    const url = await uploadFunc(file);
                    const type = getType(file);
                    let preview = url;
                    setList(prev =>
                      prev.concat([{ url: url, type: type, preview: preview, id: String(Math.random() * 1000) }])
                    );
                  }
                }
              } catch (e) {
                console.error(e);
              }
              setLoading(!1);
              target.value = '';
            }}
            multiple
          />
        </label>
      </div>
      <ImagesGrid
        images={list}
        isLoading={loading}
        getPreview={e => e.preview}
        loadMore={false}
        onSelect={item => {
          console.log('item ---> ', store, item);
        }}
        getCredit={item => {
          return (
            <div>
              <Button
                type="text"
                style={{ color: 'white' }}
                onClick={e => {
                  e.stopPropagation();
                  setList(prev => prev.filter(e => e.id !== item.id));
                }}
              >
                <Trash size={16} />
              </Button>
            </div>
          );
        }}
      />
    </div>
  );
});

export default UploadPanel;
