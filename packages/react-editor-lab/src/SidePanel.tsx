import { observer } from 'mobx-react-lite';
import { Circle, Layers, Lock, Shapes, Sparkle, Square, Star, Triangle, Type } from 'lucide-react';
import type { DesignPage, ShapeGeometry } from '@ydesign/core';
import { useActivePage, useEditorState, type EditorProps } from './hooks';

const shapes = [
  { name: '圆形', Icon: Circle, fill: '#ff5935', geometry: { kind: 'ellipse' } },
  { name: '三角形', Icon: Triangle, fill: '#02a389', geometry: { kind: 'polygon', sides: 3 } },
  { name: '星形', Icon: Star, fill: '#ffbb28', geometry: { kind: 'star', points: 5, innerRatio: 0.52 } },
  { name: '闪光', Icon: Sparkle, fill: '#8b69e9', geometry: { kind: 'star', points: 4, innerRatio: 0.32 } },
] as const;

const colors = ['#ffffff', '#fff5de', '#ffe0de', '#d2f4e7', '#dbe7ff', '#202338'];

function Elements({ store, page }: EditorProps & { page: DesignPage }) {
  const { commands } = store.editor;
  function add(name: string, fill: string, kind: 'text' | 'rect' | ShapeGeometry) {
    const id = crypto.randomUUID();
    const size = Math.min(page.width, page.height) / 4;
    const base = { id, name, fill, x: (page.width - size) / 2, y: (page.height - size) / 2, width: size, height: size };
    if (typeof kind === 'object') commands.addShape({ ...base, geometry: kind });
    else if (kind === 'rect') commands.addRect(base);
    else commands.addText({ ...base, text: '双击编辑', fontSize: size / 3, width: size * 1.5, x: (page.width - size * 1.5) / 2 });
    commands.select([id]);
  }

  return (
    <>
      <h3>添加元素</h3>
      <div className="ydl-tiles">
        <button onClick={() => add('文字', '#151831', 'text')}>
          <Type />
          文字
        </button>
        <button onClick={() => add('矩形', '#3457ef', 'rect')}>
          <Square color="#3457ef" fill="#3457ef" />
          矩形
        </button>
        {shapes.map(({ name, Icon, fill, geometry }) => (
          <button key={name} onClick={() => add(name, fill, geometry)}>
            <Icon color={fill} fill={fill} />
            {name}
          </button>
        ))}
      </div>
      <h3>画板背景</h3>
      <div className="ydl-palette">
        {colors.map(color => (
          <button
            key={color}
            style={{ background: color }}
            aria-label={`背景 ${color}`}
            aria-pressed={page.background === color}
            onClick={() => commands.updatePage({ background: color })}
          />
        ))}
      </div>
    </>
  );
}

function LayersList({ store, page }: EditorProps & { page: DesignPage }) {
  const ids = useEditorState(store, s => s.session.selectionIds);
  return (
    <div className="ydl-layers">
      <h3>当前页图层 · {page.children.length}</h3>
      {!page.children.length && <p>画板为空，请先添加元素。</p>}
      {page.children
        .slice()
        .reverse()
        .map(el => (
          <button key={el.id} aria-pressed={ids.includes(el.id)} onClick={() => store.editor.commands.select([el.id])}>
            {el.type === 'text' ? <Type /> : <Shapes />}
            <span>{el.type === 'text' ? el.text : el.name || el.type}</span>
            {el.locked && <Lock />}
          </button>
        ))}
    </div>
  );
}

export const SidePanel = observer(function SidePanel({ store }: EditorProps) {
  const page = useActivePage(store);
  const adding = store.openedSidePanel === 'elements';
  return (
    <aside className="ydl-side">
      <div className="ydl-tabs">
        <button aria-pressed={adding} onClick={() => store.openSidePanel('elements')}>
          <Shapes />
          素材
        </button>
        <button aria-pressed={!adding} onClick={() => store.openSidePanel('layers')}>
          <Layers />
          图层
        </button>
      </div>
      {adding ? <Elements store={store} page={page} /> : <LayersList store={store} page={page} />}
    </aside>
  );
});
