import React from 'react';

const SCRIPT_ID = 'ydesign-button';
const SCRIPT_SRC = 'https://static.yitu-design.com/button-v1.js';

function loadYdesignButton() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Ydesign Button 只能在浏览器中使用'));
  }
  if (typeof window.createYdesignEditor === 'function') {
    return Promise.resolve(window.createYdesignEditor);
  }

  return new Promise((resolve, reject) => {
    let script = document.getElementById(SCRIPT_ID);
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      document.body.appendChild(script);
    }

    const onLoad = () => {
      if (typeof window.createYdesignEditor === 'function') {
        resolve(window.createYdesignEditor);
      } else {
        reject(new Error('button-v1.js 已加载，但未找到 createYdesignEditor'));
      }
    };

    if (typeof window.createYdesignEditor === 'function') {
      onLoad();
      return;
    }

    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener(
      'error',
      () => reject(new Error('无法加载 Ydesign Button 脚本')),
      { once: true }
    );
  });
}

/** Live playground / 文档页通用：确保脚本就绪后再打开编辑器 */
async function openYdesignEditor(config) {
  const create = await loadYdesignButton();
  return create(config);
}

const ReactLiveScope = {
  React,
  ...React,
  openYdesignEditor,
};

export default ReactLiveScope;
