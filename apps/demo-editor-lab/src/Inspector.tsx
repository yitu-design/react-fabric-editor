import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Activity, Box, PanelsTopLeft, Radio } from 'lucide-react';
import { useActivePage, useEditorState, useSelection, type EditorProps } from '@ydesign/react-editor-lab';

const UiState = observer(function UiState({ store }: EditorProps) {
  return (
    <section>
      <h3>
        <PanelsTopLeft />
        界面状态 <code>MobX</code>
      </h3>
      <dl>
        <dt>打开的面板</dt>
        <dd>{store.openedSidePanel}</dd>
      </dl>
    </section>
  );
});

function CoreState({ store }: EditorProps) {
  const page = useActivePage(store);
  const selection = useSelection(store);
  const preview = useEditorState(store, s => s.preview);
  const zoom = useEditorState(store, s => s.session.viewport.zoom);
  const revision = useEditorState(store, s => s.revision);
  const element = selection.length === 1 ? selection[0] : null;
  const live = preview.transforms.find(t => t.id === element?.id);
  return (
    <section>
      <h3>
        <Box />
        编辑器状态 <code>Core</code>
      </h3>
      <dl>
        <dt>文档版本</dt>
        <dd>rev {revision}</dd>
        <dt>当前页元素</dt>
        <dd>{page.children.length}</dd>
        <dt>选区</dt>
        <dd>{element?.type ?? `${selection.length} 项`}</dd>
        <dt>坐标 X / Y</dt>
        <dd>{element ? `${Math.round(live?.x ?? element.x)} / ${Math.round(live?.y ?? element.y)}` : '—'}</dd>
        <dt>视口缩放</dt>
        <dd>{Math.round(zoom * 100)}%</dd>
        <dt>拖拽预览</dt>
        <dd>{preview.active ? '进行中' : '未激活'}</dd>
      </dl>
    </section>
  );
}

// 这部分属于宿主。真正接入时可把记录事件替换成防抖保存 store.toJSON()。
function ChangeLog({ store }: EditorProps) {
  const [log, setLog] = useState<{ count: number; events: string[] }>({ count: 0, events: [] });
  useEffect(
    () =>
      store.on('change', ({ revision, source, changes }) => {
        const detail = source === 'history' ? 'history' : (changes[0]?.type ?? source);
        setLog(prev => ({ count: prev.count + 1, events: [`rev ${revision}   ${detail}`, ...prev.events.slice(0, 4)] }));
      }),
    [store]
  );

  return (
    <section>
      <h3>
        <Radio />
        外部监听 <code>Host</code>
      </h3>
      <dl>
        <dt>store.on('change')</dt>
        <dd aria-live="polite">{log.count} 次</dd>
      </dl>
      {!log.count && <p>拖动元素试试。松手提交时才通知宿主，切面板和缩放不会通知。</p>}
      {log.events.map(event => (
        <div className="event" key={event}>
          {event}
        </div>
      ))}
    </section>
  );
}

export function Inspector({ store }: EditorProps) {
  return (
    <aside className="inspector">
      <h2>
        <Activity />
        状态观察
      </h2>
      <UiState store={store} />
      <CoreState store={store} />
      <ChangeLog store={store} />
    </aside>
  );
}
