---
id: images-grid
title: ImagesGrid
sidebar_position: 4
---

# `<ImagesGrid />`

The most common UI in a custom side panel is a "grid of previews you can click or drag onto the canvas". `<ImagesGrid />` is a standalone component just for that.

What it takes care of:

- **Multi-column grid** (even spacing)
- **Hover overlay** (e.g. author credit)
- **Loading spinner**
- **No-results / error fallbacks**
- **Lazy image loading** (`loading="lazy"`)

Works for Unsplash, internal image libraries, template lists, user-uploaded assets — anything you can model as an array.

---

## Basic usage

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

## Full props

```ts
interface Props<ImageType> {
  /** Array of image data */
  images: ImageType[] | undefined;

  /** Extract the preview URL from an item */
  getPreview: (image: ImageType) => string;

  /** Called on click / drop */
  onSelect: (
    image: ImageType,
    pos?: { x: number; y: number },
    element?: FabricObject,
    event?: any
  ) => void;

  /** Loading state — shows a spinner */
  isLoading: boolean;

  /** Number of columns (default 2) */
  rowsNumber?: number;

  /** Overlay at the bottom of each image (credits / tags / actions) */
  getCredit?: (image: ImageType) => React.ReactNode;

  /** Extra className per image */
  getImageClassName?: (image: ImageType) => string;

  /** crossOrigin (default 'anonymous') */
  crossOrigin?: string;

  /** Show drop shadow border */
  shadowEnabled?: boolean;

  /** Fixed image height (auto if omitted) */
  itemHeight?: number;

  /** Spacing between images (px) */
  spacing?: number;

  /** Truthy = show error UI */
  error?: any;

  /** Suppress the "no results" placeholder */
  hideNoResults?: boolean;
}
```

---

## Typical scenario: remote API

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
        placeholder="Search images…"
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

## `onSelect` args

```ts
onSelect: (
  image: ImageType,
  pos?: { x: number; y: number },
  element?: FabricObject,
  event?: any
) => void;
```

| Arg | Description |
| --- | --- |
| `image` | The raw data item from your `images` array |
| `pos` | Drop position if dragged; `undefined` on plain click |
| `element` | The canvas element the drop landed on — useful for "replace this image's src" |
| `event` | Raw mouse event plus Fabric target info |

A "smart drop" pattern:

```ts
onSelect={(img, pos, target) => {
  // 1) If dropped on an existing image, replace its src
  if (target?.type === 'image') {
    store.set({ src: img.url }, target);
    return;
  }
  // 2) Otherwise create a new one at the drop position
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

## Infinite scroll / pagination

`<ImagesGrid />` doesn't currently ship a built-in `loadMore` callback (on the roadmap). Until it lands, roll your own:

1. Wrap `ImagesGrid` in a scrollable container and listen to `scroll`
2. Or add a "Load more" button at the bottom

Example:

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
        Load more
      </Button>
    )}
  </>
);
```

---

## Pro tip: `hideNoResults`

A lazy-loaded panel (initial `images = []`) shouldn't flash "No results" before the first fetch:

```tsx
<ImagesGrid
  images={images}
  isLoading={loading}
  hideNoResults={!searched}   // only show "no results" after the user actually searched
  getPreview={/* ... */}
  onSelect={/* ... */}
/>
```

---

## Next

- 👉 [Custom Section](./custom-section)
- 👉 [Upload panel](./upload) — a canonical `<ImagesGrid />` consumer
