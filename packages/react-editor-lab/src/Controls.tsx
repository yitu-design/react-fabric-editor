import { ArrowDown, ArrowUp, Copy, Lock, Maximize, Minus, Plus, Redo2, Trash2, Undo2, Unlock, type LucideIcon } from 'lucide-react';
import { useEditorState, useSelection, type EditorProps } from './hooks';

function Tool({ icon: Icon, label, run, disabled }: { icon: LucideIcon; label: string; run: () => void; disabled?: boolean }) {
  return (
    <button title={label} aria-label={label} disabled={disabled} onClick={() => run()}>
      <Icon />
    </button>
  );
}

export function Toolbar({ store }: EditorProps) {
  const { commands } = store.editor;
  const history = useEditorState(store, s => s.history);
  const selected = useSelection(store);
  const locked = selected.some(el => el.locked);
  const first = selected[0];
  const fill = first && 'fill' in first ? first.fill : null;
  return (
    <div className="ydl-toolbar" role="group" aria-label="编辑工具">
      <Tool icon={Undo2} label="撤销" run={() => store.undo()} disabled={!history.canUndo} />
      <Tool icon={Redo2} label="重做" run={() => store.redo()} disabled={!history.canRedo} />
      <span className="ydl-divider" />
      {!first ? (
        <span>选择元素以编辑，双击文字可修改内容</span>
      ) : (
        <>
          {typeof fill === 'string' && (
            <label>
              填充
              <input
                type="color"
                aria-label="填充颜色"
                value={fill}
                disabled={locked}
                onChange={e => commands.setSelectionStyle({ fill: e.target.value })}
              />
            </label>
          )}
          <Tool icon={ArrowUp} label="上移一层" disabled={locked} run={() => commands.arrangeSelection('forward')} />
          <Tool icon={ArrowDown} label="下移一层" disabled={locked} run={() => commands.arrangeSelection('backward')} />
          <Tool icon={Copy} label="复制" disabled={locked} run={() => commands.duplicateSelection()} />
          <Tool
            icon={locked ? Unlock : Lock}
            label={locked ? '解锁' : '锁定'}
            run={() => (locked ? commands.unlockSelection() : commands.lockSelection())}
          />
          <Tool icon={Trash2} label="删除" disabled={locked} run={() => commands.deleteSelection()} />
        </>
      )}
    </div>
  );
}

export function Pages({ store }: EditorProps) {
  const pages = useEditorState(store, s => s.document.pages);
  const activeId = useEditorState(store, s => s.session.activePageId);
  return (
    <div className="ydl-pages">
      <select aria-label="当前页" value={activeId} onChange={e => store.editor.commands.setActivePage(e.target.value)}>
        {pages.map((page, i) => (
          <option key={page.id} value={page.id}>
            第 {i + 1} 页 / {pages.length}
          </option>
        ))}
      </select>
      <Tool icon={Plus} label="新增页面" run={() => store.addPage()} />
    </div>
  );
}

export function ZoomButtons({ store }: EditorProps) {
  const zoom = useEditorState(store, s => s.session.viewport.zoom);
  const { commands } = store.editor;
  return (
    <div className="ydl-zoom">
      <Tool icon={Minus} label="缩小" run={() => commands.zoomOut()} />
      <button title="实际大小" onClick={() => commands.zoomToActualSize()}>
        {Math.round(zoom * 100)}%
      </button>
      <Tool icon={Plus} label="放大" run={() => commands.zoomIn()} />
      <Tool icon={Maximize} label="适合窗口" run={() => commands.zoomToFit()} />
    </div>
  );
}
