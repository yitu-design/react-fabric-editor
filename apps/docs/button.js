import React from 'react';

const Button = ({ showResult }) => {
  const [result, setResult] = React.useState(null);

  React.useEffect(() => {
    if (document.getElementById('ydesign-button')) {
      return;
    }
    const script = document.createElement('script');
    script.id = 'ydesign-button';
    // 生产 CDN；文档站本地预览也可改为 /studio/button-v1.js（需同域托管）
    script.src = 'https://static.yitu-design.com/button-v1.js';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const handleOpen = () => {
    if (typeof window.createYdesignEditor !== 'function') {
      alert('Ydesign Button script 还未就绪，请稍后再试');
      return;
    }

    window.createYdesignEditor({
      key: 'DEMO_API_KEY',
      // 默认打开 https://yitu-design.com/studio ；本地可覆盖：
      // url: 'http://localhost:5174/studio/',
      sections: ['templates', 'photos', 'text', 'shapes', 'background'],
      publishLabel: '完成',
      onPublish: ({ dataURL, json }) => {
        setResult(dataURL);
        console.log('[ydesign] exported json', json);
      },
    });
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <button className="button button--primary" onClick={handleOpen}>
        打开 Ydesign 编辑器
      </button>

      {result && showResult && (
        <>
          <p>导出结果：</p>
          <img id="result" src={result} style={{ height: '200px' }} alt="Ydesign export" />
        </>
      )}
    </div>
  );
};

export default Button;
