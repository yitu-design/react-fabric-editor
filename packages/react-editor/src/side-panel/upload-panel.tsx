import type { StoreType } from '../model/store';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useEffect, useRef, useState } from 'react';
import { Plus, Trash } from 'lucide-react';

import { localFileToURL } from '@/utils/file';
import { ImagesGrid } from './images-grid';
import { translate } from '@/utils/l10n';
import { observer } from 'mobx-react-lite';

export type UploadAsset = {
  url: string;
  preview?: string;
  type?: string;
  id?: string;
};

let uploadFunc: (file: File) => Promise<string> = async file => {
  const url = await localFileToURL(file);
  return String(url);
};
export function setUploadFunc(func: (file: File) => Promise<string>) {
  uploadFunc = func;
}

let assetsList: UploadAsset[] = [];
const assetsListeners = new Set<(list: UploadAsset[]) => void>();

/** iframe / 宿主可通过此 API 预置上传面板素材（如 Button 的 uploads） */
export function setUploadAssets(list: UploadAsset[]) {
  assetsList = (list || []).map((item, index) => ({
    url: item.url,
    preview: item.preview || item.url,
    type: item.type || 'image',
    id: item.id || `upload-${index}-${Math.random().toString(36).slice(2, 8)}`,
  }));
  assetsListeners.forEach(listener => listener([...assetsList]));
}

export function getUploadAssets() {
  return [...assetsList];
}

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
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onAssets = (next: UploadAsset[]) => setList(next);
    assetsListeners.add(onAssets);
    setList([...assetsList]);
    return () => {
      assetsListeners.delete(onAssets);
    };
  }, []);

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
            setLoading(true);
            try {
              if (target.files) {
                for (const file of target.files) {
                  const url = await uploadFunc(file);
                  const type = getType(file);
                  const preview = url;
                  const item = { url, type, preview, id: String(Math.random() * 1000) };
                  setList(prev => {
                    const next = prev.concat([item]);
                    assetsList = next;
                    return next;
                  });
                }
              }
            } catch (err) {
              console.error(err);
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
        getPreview={e => e.preview || e.url}
        loadMore={false}
        onSelect={async item => {
          if (!item?.url) return;
          await store.addElement({
            type: 'image',
            src: item.url,
            left: 0,
            top: 0,
          });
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
                  setList(prev => {
                    const next = prev.filter(e => e.id !== item.id);
                    assetsList = next;
                    return next;
                  });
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
