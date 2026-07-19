import type { StoreType } from '../model/store';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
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
    <div className="flex h-full flex-col">
      <div className="h-[45px] pt-1.5">{translate('sidePanel.uploadTip')}</div>
      <div className="mb-[15px]">
        <Button className="w-full" disabled={loading} onClick={() => fileRef.current?.click()}>
          {loading ? <Spinner /> : <Plus size={16} />}
          {translate('sidePanel.uploadImage')}
        </Button>
        <input
          type="file"
          ref={fileRef}
          className="hidden"
          onChange={async e => {
            const { target } = e;
            console.log(target);
            setLoading(true);
            try {
              if (target.files) {
                for (const file of target.files) {
                  const url = await uploadFunc(file);
                  const type = getType(file);
                  const preview = url;
                  setList(prev => prev.concat([{ url, type, preview, id: String(Math.random() * 1000) }]));
                }
              }
            } catch (e) {
              console.error(e);
            }
            setLoading(false);
            target.value = '';
          }}
          multiple
        />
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
                variant="ghost"
                size="icon-sm"
                className="text-white hover:bg-white/10 hover:text-white"
                aria-label="删除上传文件"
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
