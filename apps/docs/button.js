import React from 'react';

const Button = ({ showResult }) => {
  const [result, setResult] = React.useState(null);

  React.useEffect(() => {
    // 脚本只加载一次（避免文档里多个 <Button /> 实例重复注入）
    if (document.getElementById('ydesign-button')) {
      return;
    }
    const script = document.createElement('script');
    script.id = 'ydesign-button';
    script.src = 'https://embed.ydesign.com/button-v1.js';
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
      // 可选：从 URL 加载一份初始模板
      jsonUrl: 'https://demo.ydesign.com/templates/demo-cover.json',
      // 只展示最常用的 5 个面板，保证弹窗里 UI 简洁
      sections: ['templates', 'photos', 'text', 'shapes', 'background'],
      publishLabel: '完成',
      // 用户点击"完成"后触发
      onPublish: ({ dataURL, json }) => {
        setResult(dataURL);
        // 业务侧可以把 json 存到自己的服务器，下次用 jsonUrl 恢复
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
