import React from 'react';

/**
 * 最小可运行的 fabric.js JSON 示例
 * - 一个 workarea（画布底板）
 * - 一张网络图片
 * - 一段带字体的文字
 */
const DEFAULT_JSON = {
  version: '6.9.1',
  width: 1080,
  height: 1080,
  objects: [
    {
      id: 'workarea',
      type: 'Rect',
      name: 'workarea',
      left: 0,
      top: 0,
      width: 1080,
      height: 1080,
      fill: '#ffffff',
      selectable: false,
      hasControls: false,
      lockMovementX: true,
      lockMovementY: true,
      originX: 'left',
      originY: 'top',
      strokeWidth: 0,
    },
    {
      id: 'bg-image',
      type: 'Image',
      src: 'https://images.unsplash.com/photo-1525268771113-32d9e9021a97?w=1080&q=80',
      left: 0,
      top: 0,
      width: 1080,
      height: 1080,
      scaleX: 1,
      scaleY: 1,
      originX: 'left',
      originY: 'top',
      crossOrigin: 'anonymous',
      selectable: true,
      strokeWidth: 0,
    },
    {
      id: 'title-text',
      type: 'Textbox',
      text: 'Hello Ydesign',
      left: 120,
      top: 420,
      width: 840,
      height: 240,
      fontSize: 140,
      fontFamily: 'Roboto',
      fontWeight: 'normal',
      fontStyle: 'normal',
      fill: 'rgba(255, 255, 255, 1)',
      textAlign: 'center',
      lineHeight: 1.2,
      charSpacing: 0,
      stroke: 'rgba(0, 0, 0, 1)',
      strokeWidth: 8,
      paintFirst: 'stroke',
      originX: 'left',
      originY: 'top',
    },
  ],
  clipPath: {
    id: 'workarea',
    type: 'Rect',
    name: 'workarea',
    left: 0,
    top: 0,
    width: 1080,
    height: 1080,
    fill: '#ffffff',
    originX: 'left',
    originY: 'top',
  },
};

/** 默认字体：Google Fonts 的 Roboto，公开可访问 */
const DEFAULT_FONTS = [
  {
    fontFamily: 'Roboto',
    url: 'https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Me5Q.ttf',
  },
];

// ⚠️ Demo 专用 key，请勿用于生产环境
// 正式申请 API Key：https://ydesign.com/cabinet
const DEMO_KEY = 'YOUR_API_KEY';

const RENDER_ENDPOINT = 'https://api.ydesign.com/api/render/image';

const downloadFile = async (url, filename) => {
  const response = await fetch(url);
  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
};

const CloudRenderDemo = () => {
  const [format, setFormat] = React.useState('jpeg');
  const [quality, setQuality] = React.useState(1);
  const [multiplier, setMultiplier] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [image, setImage] = React.useState(null);
  const [error, setError] = React.useState(null);

  const handleRender = async () => {
    setLoading(true);
    setImage(null);
    setError(null);
    try {
      const json = JSON.parse(document.getElementById('design-input').value);
      const fonts = JSON.parse(document.getElementById('fonts-input').value);

      const req = await fetch(RENDER_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${DEMO_KEY}`,
        },
        body: JSON.stringify({
          json,
          format,
          quality,
          multiplier,
          fonts,
        }),
      });

      const data = await req.json();

      if (!req.ok || data.success === false) {
        throw new Error(data.message || `Render failed: ${req.status}`);
      }

      setImage(data.url);
    } catch (e) {
      console.error(e);
      setError(e.message || 'Something went wrong...');
    }
    setLoading(false);
  };

  const labelStyle = { width: '120px', fontWeight: 500 };
  const rowStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '6px 0',
  };

  return (
    <div>
      <h4>设计稿 JSON（store.toJSON() 的结果）：</h4>
      <textarea
        id="design-input"
        rows="10"
        style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }}
        defaultValue={JSON.stringify(DEFAULT_JSON, null, 2)}
      />

      <h4 style={{ marginTop: 20 }}>字体列表（非系统字体必填）：</h4>
      <textarea
        id="fonts-input"
        rows="5"
        style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }}
        defaultValue={JSON.stringify(DEFAULT_FONTS, null, 2)}
      />

      <h4 style={{ marginTop: 20 }}>渲染选项：</h4>

      <div style={rowStyle}>
        <div style={labelStyle}>Format:</div>
        <select value={format} onChange={e => setFormat(e.target.value)}>
          <option value="jpeg">JPEG</option>
          <option value="png">PNG</option>
          <option value="webp">WebP</option>
        </select>
      </div>

      {(format === 'jpeg' || format === 'webp') && (
        <div style={rowStyle}>
          <div style={labelStyle}>Quality:</div>
          <input type="range" min="0.1" max="1" step="0.05" value={quality} onChange={e => setQuality(parseFloat(e.target.value))} />
          <span>{quality}</span>
        </div>
      )}

      <div style={rowStyle}>
        <div style={labelStyle}>Multiplier:</div>
        <input type="range" min="1" max="4" step="1" value={multiplier} onChange={e => setMultiplier(parseInt(e.target.value, 10))} />
        <span>
          {multiplier}× （输出 {1080 * multiplier}×{1080 * multiplier}）
        </span>
      </div>

      <p style={{ marginTop: 16 }}>
        <button id="generate-button" className="button button--primary" onClick={handleRender} disabled={loading}>
          {loading ? '云端渲染中…' : '开始渲染'}
        </button>
        {image && (
          <button className="button button--secondary" style={{ marginLeft: 12 }} onClick={() => downloadFile(image, `ydesign-render.${format}`)}>
            下载
          </button>
        )}
      </p>

      {error && (
        <div
          style={{
            padding: 12,
            marginTop: 12,
            background: 'rgba(255, 77, 79, 0.08)',
            border: '1px solid rgba(255, 77, 79, 0.3)',
            borderRadius: 6,
            color: '#ff4d4f',
          }}
        >
          ❌ {error}
        </div>
      )}

      {image && (
        <div style={{ marginTop: 16 }}>
          <img style={{ maxWidth: '100%', borderRadius: 6 }} src={image} alt="Rendered result" />
        </div>
      )}
    </div>
  );
};

export default CloudRenderDemo;
