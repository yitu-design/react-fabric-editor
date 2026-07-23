/**
 * Ydesign Button — 通过 iframe 弹窗嵌入编辑器。
 * 脚本 CDN：https://static.yitu-design.com/button-v1.js
 * 默认 Studio：https://yitu-design.com/studio
 *
 * 协议（postMessage）：
 * - 宿主 → studio：jsonLoad / setUploads / setTemplates / setTranslations / uploadComplete
 * - studio → 宿主：studioReady / publish / change / upload
 */
function createYdesignEditor(config) {
  const productionSrc = config.url || 'https://yitu-design.com/studio';
  const studioOrigin = (() => {
    try {
      return new URL(productionSrc, window.location.href).origin;
    } catch {
      return '*';
    }
  })();

  const isFromStudio = event => {
    // 本地 / 自定义 url 时放宽；生产可改为严格比对 studioOrigin
    if (!config.strictOrigin) return true;
    return event.origin === studioOrigin;
  };

  const handlePublish = event => {
    if (!isFromStudio(event) || event.data?.type !== 'publish') return;
    if (event.data?.dataURL && config.onPublish) {
      config.onPublish({ ...event.data });
      destroy();
    }
  };
  window.addEventListener('message', handlePublish, false);

  const handleChange = event => {
    if (!isFromStudio(event) || event.data?.type !== 'change') return;
    if (event.data?.json && config.onChange) {
      config.onChange({ ...event.data });
    }
  };
  window.addEventListener('message', handleChange, false);

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '0px';
  container.style.left = '0px';
  container.style.width = '100vw';
  container.style.height = '100vh';
  container.style.zIndex = '10000';
  document.body.appendChild(container);

  const backdrop = document.createElement('div');
  backdrop.className = 'ydesign-backdrop';
  backdrop.style.position = 'absolute';
  backdrop.style.top = '0px';
  backdrop.style.left = '0px';
  backdrop.style.width = '100%';
  backdrop.style.height = '100%';
  backdrop.style.backgroundColor = 'rgba(0,0,0,0.5)';
  backdrop.style.display = 'block';
  container.appendChild(backdrop);
  backdrop.onclick = () => {
    destroy();
  };

  let destroyed = false;
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    window.removeEventListener('message', handlePublish, false);
    window.removeEventListener('message', handleChange, false);
    window.removeEventListener('message', handleUpload, false);
    window.removeEventListener('message', handleStudioReady, false);
    window.removeEventListener('resize', onResize);
    if (container.parentElement) {
      container.parentElement.removeChild(container);
    }
  };

  const iframe = document.createElement('iframe');
  container.appendChild(iframe);
  iframe.className = 'ydesign-iframe';
  iframe.allow = 'clipboard-read; clipboard-write';
  iframe.style.width = 'calc(100vw - 100px)';
  iframe.style.height = window.innerHeight - 100 + 'px';
  iframe.style.minWidth = '400px';
  iframe.style.maxWidth = '100vw';
  iframe.style.position = 'absolute';
  iframe.style.top = '50%';
  iframe.style.left = '50%';
  iframe.style.transform = 'translate(-50%, -50%)';
  iframe.style.border = 'none';
  iframe.style.borderRadius = '5px';
  iframe.style.background = '#fff';

  const onResize = () => {
    iframe.style.height = window.innerHeight - 100 + 'px';
  };
  window.addEventListener('resize', onResize);

  let src = `${productionSrc}?KEY=${encodeURIComponent(config.key || '')}`;

  if (config.width) {
    src += `&width=${config.width}`;
  }
  if (config.height) {
    src += `&height=${config.height}`;
  }
  if (config.sections) {
    if (config.sections.length === 0) {
      src += '&sections=false';
    } else {
      src += `&sections=${encodeURIComponent(config.sections.join(','))}`;
    }
  }
  if (config.defaultSection) {
    src += `&defaultSection=${encodeURIComponent(config.defaultSection)}`;
  }
  if (config.jsonUrl) {
    src += `&jsonUrl=${encodeURIComponent(config.jsonUrl)}`;
  }
  if (config.publishLabel) {
    src += `&publishLabel=${encodeURIComponent(config.publishLabel)}`;
  }

  const postToStudio = payload => {
    if (!iframe.contentWindow || destroyed) return;
    iframe.contentWindow.postMessage(payload, '*');
  };

  const flushBootstrapMessages = () => {
    if (config.json) {
      postToStudio({ type: 'jsonLoad', json: config.json });
    }
    if (config.uploads) {
      postToStudio({ type: 'setUploads', uploads: config.uploads });
    }
    if (config.templates) {
      postToStudio({ type: 'setTemplates', templates: config.templates });
    }
    if (config.translations) {
      postToStudio({ type: 'setTranslations', translations: config.translations });
    }
  };

  let bootstrapped = false;
  const handleStudioReady = event => {
    if (!isFromStudio(event) || event.data?.type !== 'studioReady') return;
    if (bootstrapped) return;
    bootstrapped = true;
    flushBootstrapMessages();
  };
  window.addEventListener('message', handleStudioReady, false);

  // 兼容旧 studio：若未发 studioReady，iframe load 后仍尝试注入一次
  iframe.addEventListener('load', () => {
    window.setTimeout(() => {
      if (!bootstrapped) {
        bootstrapped = true;
        flushBootstrapMessages();
      }
    }, 800);
  });

  const handleUpload = async event => {
    if (!isFromStudio(event) || event.data?.type !== 'upload') return;
    if (!config.uploadFunc || !event.data?.dataURL) return;
    try {
      const url = await config.uploadFunc({
        dataURL: event.data.dataURL,
        id: event.data.id,
        name: event.data.name,
        mime: event.data.mime,
      });
      postToStudio({
        type: 'uploadComplete',
        url,
        id: event.data.id,
      });
    } catch (err) {
      console.error('[ydesign-button] uploadFunc failed', err);
      postToStudio({
        type: 'uploadComplete',
        url: '',
        id: event.data.id,
        error: String(err && err.message ? err.message : err),
      });
    }
  };
  window.addEventListener('message', handleUpload, false);

  iframe.src = src;

  return {
    destroy,
  };
}

window.createYdesignEditor = createYdesignEditor;
