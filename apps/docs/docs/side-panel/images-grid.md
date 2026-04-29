---
id: images-grid
title: ImagesGrid 组件
sidebar_position: 4
---

# `<ImagesGrid />`

写自定义素材面板时，最常见的就是"展示一组预览图，用户点击或拖拽进画布"。为此 Ydesign 把这个网格组件抽出来单独导出 —— `<ImagesGrid />`。

它负责的事情：

- **多列网格布局**（每列平均分配空间）
- **悬浮水印信息**（比如作者署名）
- **加载 loading**
- **无结果 / 错误占位**
- **图片懒加载**（`loading="lazy"`）

不管你的数据来源是 Unsplash、自家图床、模板列表、用户素材库…… 都可以直接套用。

---

## 基本用法

```tsx
import { ImagesGrid } from '@ydesign/react/side-panel/images-grid';

<ImagesGrid
  images={[{ url: 'https://cdn.example.com/a.jpg' }, { url: 'https://cdn.example.com/b.jpg' }]}
  getPreview={item => item.url}
  onSelect={item => {
    store.addElement({ type: 'image', src: item.url, left: 50, top: 50 });
  }}
/>;
```

---

## Props 完整列表

```ts
interface Props<ImageType> {
  /** 图片数据数组 */
  images: ImageType[] | undefined;

  /** 从一项数据中提取预览图 URL */
  getPreview: (image: ImageType) => string;

  /** 点击 / 选中时触发 */
  onSelect: (
    image: ImageType,
    pos?: { x: number; y: number },
    element?: FabricObject,
    event?: any
  ) => void;

  /** 是否正在加载（会展示 Spin） */
  isLoading: boolean;

  /** 列数（默认 2） */
  rowsNumber?: number;

  /** 在每张图底部叠加一段署名 / 标签（lucide-react 图标、JSX 都行） */
  getCredit?: (image: ImageType) => React.ReactNode;

  /** 给每张图叠加 className（用于额外样式） */
  getImageClassName?: (image: ImageType) => string;

  /** 跨域（默认 'anonymous'） */
  crossOrigin?: string;

  /** 是否显示阴影边框 */
  shadowEnabled?: boolean;

  /** 固定每张图的高度（不传则按原图比例） */
  itemHeight?: number;

  /** 图片间距（px） */
  spacing?: number;

  /** 错误状态（任何 truthy 值都会展示错误 UI） */
  error?: any;

  /** 不展示"无结果"占位（对列表本来就可能为空的场景很有用） */
  hideNoResults?: boolean;
}
```

---

## 典型场景：接入远程 API

```tsx
import { useEffect, useState } from 'react';
import { ImagesGrid } from '@ydesign/react/side-panel/images-grid';
import { observer } from 'mobx-react-lite';
import { Input } from 'antd';

const MyPhotosPanel = observer(({ store }) => {
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const loadImages = async (query = '') => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/photos?q=${query}`);
      const json = await res.json();
      setImages(json.list);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImages();
  }, []);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Input.Search
        placeholder="搜索图片…"
        onSearch={q => loadImages(q)}
        style={{ marginBottom: 12 }}
      />
      <ImagesGrid
        images={images}
        isLoading={loading}
        error={error}
        getPreview={img => img.thumbnail}
        rowsNumber={2}
        getCredit={img => <span>by {img.author}</span>}
        onSelect={async (img, pos) => {
          // pos 会在"拖拽落到画布"时带坐标
          store.addElement({
            type: 'image',
            src: img.url,
            left: pos?.x ?? 50,
            top: pos?.y ?? 50,
            width: img.width,
            height: img.height,
          });
        }}
      />
    </div>
  );
});
```

---

## `onSelect` 的参数

```ts
onSelect: (
  image: ImageType,
  pos?: { x: number; y: number },
  element?: FabricObject,
  event?: any
) => void;
```

| 参数 | 说明 |
| --- | --- |
| `image` | 当前被选中的数据项（就是你传进 `images` 数组里的原始对象） |
| `pos` | 鼠标拖拽放下的位置；如果是点击则为 `undefined` |
| `element` | 拖拽落到的画布元素（用于"把新图拖到某张图上替换它"这种场景） |
| `event` | 原始鼠标事件（含 Fabric 的 target 等额外信息） |

典型的"智能拖拽"实现：

```ts
onSelect={(img, pos, target) => {
  // 1) 如果拖到了某张图片上，替换它
  if (target?.type === 'image') {
    store.set({ src: img.url }, target);
    return;
  }
  // 2) 否则在鼠标位置新建
  store.addElement({
    type: 'image',
    src: img.url,
    left: pos?.x ?? store.width / 2,
    top: pos?.y ?? store.height / 2,
    width: 300,
    height: 300,
  });
}}
```

---

## 无限滚动 / 分页

`<ImagesGrid />` 目前**没有内置的 `loadMore` 回调**（仍在规划中）。在它完善之前，推荐的做法：

1. 用一个容器包住 `ImagesGrid`，自己监听 scroll
2. 或者底部放一个 "加载更多" 按钮

示例：

```tsx
const [page, setPage] = useState(1);
const [images, setImages] = useState<any[]>([]);
const [hasMore, setHasMore] = useState(true);

async function loadNext() {
  const res = await fetch(`/api/photos?page=${page}`).then(r => r.json());
  setImages(prev => [...prev, ...res.list]);
  setHasMore(res.hasMore);
  setPage(p => p + 1);
}

return (
  <>
    <ImagesGrid images={images} isLoading={false} getPreview={i => i.url} onSelect={/* ... */} />
    {hasMore && (
      <Button block onClick={loadNext}>
        加载更多
      </Button>
    )}
  </>
);
```

---

## 一个实用提示：`hideNoResults`

场景：你有一个**懒加载**的面板（初始 images 是 `[]`），但不想让用户一打开就看到"暂无结果"提示：

```tsx
<ImagesGrid
  images={images}
  isLoading={loading}
  hideNoResults={!searched}   // 用户真正搜索过才允许显示"暂无结果"
  getPreview={/* ... */}
  onSelect={/* ... */}
/>
```

---

## 下一步

- 👉 [自定义 Section](./custom-section)
- 👉 [Upload Panel](./upload) —— `<ImagesGrid />` 的一个典型使用场景
