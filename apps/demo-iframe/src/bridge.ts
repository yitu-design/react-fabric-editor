import type { StoreType } from '@ydesign/react-editor/model/store';
import { setTranslations } from '@ydesign/react-editor/config';
import { setUploadAssets, setUploadFunc } from '@ydesign/react-editor/side-panel/upload-panel';

type ParentMessage =
  | { type: 'jsonLoad'; json: Parameters<StoreType['loadJSON']>[0] }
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
export function attachIframeBridge(store: StoreType, jsonUrl?: string | null) {
  const pendingUploads = new Map<string, PendingUpload>();
  const controller = new AbortController();
  let loading = Boolean(jsonUrl);
  let changeTimer: number | undefined;

  const loadInitial = async () => {
    if (!jsonUrl) return;
    const { signal } = controller;
    try {
      const response = await fetch(jsonUrl, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      if (!signal.aborted) await store.loadJSON(json);
    } catch (err) {
      if (!signal.aborted) console.error('[ydesign-studio] failed to load jsonUrl', err);
    } finally {
      loading = false;
    }
  };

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
    if (event.source !== window.parent) return;
    const data = event.data;
    if (!data || typeof data !== 'object' || !('type' in data)) return;

    switch (data.type) {
      case 'jsonLoad':
        if (data.json) {
          // button-v1.js 在 800ms 后可能提前注入设计稿，优先使用宿主的新数据。
          controller.abort();
          try {
            await store.loadJSON(data.json);
            // 切换文档后，不能用上一份文档的保存定时器回传新文档。
            window.clearTimeout(changeTimer);
          } catch (err) {
            console.error('[ydesign-studio] failed to load document', err);
          }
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
          setTranslations(data.translations);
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

  const disposeChange = store.on('change', () => {
    if (loading) return;
    window.clearTimeout(changeTimer);
    changeTimer = window.setTimeout(() => {
      postToParent({ type: 'change', json: store.toJSON() });
    }, 400);
  });

  const publish = async () => {
    const json = store.toJSON();
    const dataURL = await store.toDataURL({ mimeType: 'image/png', pixelRatio: 1, quality: 1 });
    postToParent({ type: 'publish', dataURL, json });
  };

  return {
    ready: loadInitial(),
    publish,
    dispose: () => {
      controller.abort();
      window.removeEventListener('message', onMessage);
      disposeChange();
      window.clearTimeout(changeTimer);
      pendingUploads.forEach(upload => upload.reject(new Error('Studio closed')));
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
