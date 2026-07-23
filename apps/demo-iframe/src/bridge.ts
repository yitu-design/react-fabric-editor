import type { StoreType } from '@ydesign/react-editor/model/store';
import { setTranslations } from '@ydesign/react-editor/config';
import { setUploadAssets, setUploadFunc } from '@ydesign/react-editor/side-panel/upload-panel';
import { reaction } from 'mobx';

type ParentMessage =
  | { type: 'jsonLoad'; json: unknown }
  | { type: 'setUploads'; uploads: Array<{ url: string; preview?: string }> }
  | { type: 'setTemplates'; templates: unknown }
  | { type: 'setTranslations'; translations: Record<string, unknown> }
  | { type: 'uploadComplete'; url: string; id: string };

type PendingUpload = {
  resolve: (url: string) => void;
  reject: (err: Error) => void;
};

/**
 * 与 button-v1.js 约定的 postMessage 协议：
 * - 宿主 → studio：jsonLoad / setUploads / setTemplates / setTranslations / uploadComplete
 * - studio → 宿主：publish / change / upload
 */
export function attachIframeBridge(store: StoreType) {
  const pendingUploads = new Map<string, PendingUpload>();

  const postToParent = (payload: Record<string, unknown>) => {
    if (window.parent === window) return;
    window.parent.postMessage(payload, '*');
  };

  setUploadFunc(async (file: File) => {
    const dataURL = await fileToDataURL(file);
    const id = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // 宿主未提供 uploadFunc 时，本地 blob / dataURL 兜底
    if (window.parent === window) {
      return dataURL;
    }

    return new Promise<string>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        pendingUploads.delete(id);
        // 超时回退为本地 dataURL，避免卡死上传面板
        resolve(dataURL);
      }, 15000);

      pendingUploads.set(id, {
        resolve: url => {
          window.clearTimeout(timer);
          resolve(url);
        },
        reject: err => {
          window.clearTimeout(timer);
          reject(err);
        },
      });

      postToParent({ type: 'upload', dataURL, id, name: file.name, mime: file.type });
    });
  });

  const onMessage = async (event: MessageEvent<ParentMessage>) => {
    const data = event.data;
    if (!data || typeof data !== 'object' || !('type' in data)) return;

    switch (data.type) {
      case 'jsonLoad':
        if (data.json) {
          await store.loadJSON(data.json as any);
          store.ensurePagesInitialized?.();
          store.editor?.historyHandler.init();
        }
        break;
      case 'setUploads':
        setUploadAssets(data.uploads || []);
        break;
      case 'setTemplates':
        // 模板面板仍为参考实现；宿主请优先用 json / jsonUrl 注入设计稿
        console.info('[ydesign-studio] setTemplates received', data.templates);
        break;
      case 'setTranslations':
        if (data.translations) {
          setTranslations(data.translations as any);
        }
        break;
      case 'uploadComplete': {
        const pending = pendingUploads.get(data.id);
        if (pending) {
          pendingUploads.delete(data.id);
          if (data.url) pending.resolve(data.url);
          else pending.reject(new Error('uploadComplete missing url'));
        }
        break;
      }
      default:
        break;
    }
  };

  window.addEventListener('message', onMessage);

  // 画布对象变化时通知宿主（节流）
  let changeTimer: number | undefined;
  const disposeChange = reaction(
    () => store.objects,
    () => {
      window.clearTimeout(changeTimer);
      changeTimer = window.setTimeout(() => {
        const json = store.toDocumentJSON?.() ?? store.toJSON();
        if (!json) return;
        postToParent({ type: 'change', json });
      }, 400);
    }
  );

  const publish = async () => {
    const dataURL = await store.toDataURL({ format: 'png', multiplier: 1, quality: 1 });
    const json = store.toDocumentJSON?.() ?? store.toJSON();
    postToParent({ type: 'publish', dataURL, json });
  };

  return {
    publish,
    dispose: () => {
      window.removeEventListener('message', onMessage);
      disposeChange();
      window.clearTimeout(changeTimer);
      pendingUploads.clear();
    },
  };
}

function fileToDataURL(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.readAsDataURL(file);
  });
}
