import React, { useEffect, useState } from 'react';
import { createEditor, type HeadlessEditor } from '@ydesign/core/headless';
import {
  FabricRenderer,
  createGuidelinesPlugin,
  createImageFiltersPlugin,
  createImageStrokePlugin,
  createRulerPlugin,
  defineFabricPlugin,
} from '@ydesign/core';
import {
  EditorCanvas,
  EditorProvider,
  EditorThemeScope,
  useCommand,
  useEditor,
  useEditorState,
  useHistory,
  usePages,
  useSelection,
  type EditorThemeMode,
} from '@ydesign/react-editor/hooks';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const customSelectionStylePlugin = defineFabricPlugin({
  name: 'demo-selection-style',
  setupCanvas(canvas) {
    const prev = canvas.selectionBorderColor;
    canvas.selectionBorderColor = '#2563eb';
    return () => {
      canvas.selectionBorderColor = prev;
    };
  },
});

interface PluginToggles {
  history: boolean;
  guidelines: boolean;
  ruler: boolean;
  imageStroke: boolean;
  imageFilters: boolean;
}

function Toolbar({
  mode,
  onToggleMode,
  historyEnabled,
}: {
  mode: EditorThemeMode;
  onToggleMode: () => void;
  historyEnabled: boolean;
}) {
  const editor = useEditor();
  const { selectionIds, elements, angle } = useSelection();
  const { canUndo, canRedo, undo, redo } = useHistory();
  const addRect = useCommand('addRect');
  const rotateSelection = useCommand('rotateSelection');
  const alignSelection = useCommand('alignSelection');
  const lockSelection = useCommand('lockSelection');
  const unlockSelection = useCommand('unlockSelection');
  const groupSelection = useCommand('groupSelection');
  const ungroupSelection = useCommand('ungroupSelection');
  const removeElement = useCommand('removeElement');

  const [angleInput, setAngleInput] = useState('0');
  useEffect(() => {
    setAngleInput(angle === null ? '' : String(Math.round(angle)));
  }, [angle]);

  const handleAddRect = () => {
    const id = `rect-${Date.now().toString(36)}`;
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    addRect({
      id,
      x: 60 + Math.floor(Math.random() * 280),
      y: 60 + Math.floor(Math.random() * 180),
      width: 120,
      height: 80,
      fill: color,
    });
    editor.select([id]);
  };

  const isLocked = elements.length > 0 && elements.every(e => e.locked);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8,
        alignItems: 'center',
        padding: '10px 16px',
        borderBottom: '1px solid var(--yd-border)',
        background: 'var(--yd-bg)',
        color: 'var(--yd-fg)',
      }}
    >
      <strong style={{ marginRight: 8 }}>YDesign v2（独立 Demo）</strong>
      <button onClick={handleAddRect}>+ 添加矩形</button>
      <button onClick={() => undo()} disabled={!historyEnabled || !canUndo}>
        撤销
      </button>
      <button onClick={() => redo()} disabled={!historyEnabled || !canRedo}>
        重做
      </button>
      <span style={{ opacity: 0.3 }}>|</span>
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13 }}>
        角度:
        <input
          type="number"
          value={angleInput}
          disabled={selectionIds.length === 0}
          onChange={e => setAngleInput(e.target.value)}
          onBlur={() => {
            const val = Number(angleInput);
            if (!Number.isNaN(val)) rotateSelection(val);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              const val = Number(angleInput);
              if (!Number.isNaN(val)) rotateSelection(val);
            }
          }}
          style={{ width: 64, padding: '2px 6px' }}
        />
      </label>
      <button onClick={() => alignSelection('left')} disabled={selectionIds.length === 0}>
        左对齐
      </button>
      <button onClick={() => alignSelection('center')} disabled={selectionIds.length === 0}>
        水平居中
      </button>
      <button onClick={() => alignSelection('right')} disabled={selectionIds.length === 0}>
        右对齐
      </button>
      <button
        onClick={() => (isLocked ? unlockSelection() : lockSelection())}
        disabled={selectionIds.length === 0}
      >
        {isLocked ? '解锁' : '锁定'}
      </button>
      <button onClick={() => groupSelection()} disabled={selectionIds.length < 2}>
        组合
      </button>
      <button
        onClick={() => ungroupSelection()}
        disabled={!(elements.length === 1 && elements[0].type === 'group')}
      >
        解组
      </button>
      <button
        onClick={() => {
          for (const id of selectionIds) removeElement(id);
          editor.select([]);
        }}
        disabled={selectionIds.length === 0}
      >
        删除
      </button>
      <span style={{ opacity: 0.3 }}>|</span>
      <button onClick={onToggleMode}>
        实例主题：{mode === 'light' ? '切暗色' : '切亮色'}
      </button>
    </div>
  );
}

function Sidebar({
  toggles,
  onTogglePlugin,
}: {
  toggles: PluginToggles;
  onTogglePlugin: (key: keyof PluginToggles) => void;
}) {
  const editor = useEditor();
  const { pages, activePageId, setActivePage, addPage, removePage } = usePages();
  const { selectionIds, select } = useSelection();
  const revision = useEditorState(s => s.revision);
  const activePage = pages.find(p => p.id === activePageId);
  const installed = editor.getInstalledPlugins();

  return (
    <aside
      style={{
        width: 280,
        borderRight: '1px solid var(--yd-border)',
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        background: 'var(--yd-bg)',
        color: 'var(--yd-fg)',
        fontSize: 13,
        overflowY: 'auto',
      }}
    >
      <div>
        <strong style={{ display: 'block', marginBottom: 8 }}>可插拔插件开关</strong>
        {(
          [
            ['history', '通用：历史撤销 (history)'],
            ['guidelines', 'Fabric 插件：对齐参考线'],
            ['ruler', 'Fabric 插件：画布标尺'],
            ['imageStroke', 'Fabric 插件：图片描边'],
            ['imageFilters', 'Fabric 插件：图片滤镜'],
          ] as Array<[keyof PluginToggles, string]>
        ).map(([key, label]) => (
          <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={toggles[key]}
              onChange={() => onTogglePlugin(key)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <strong>页面 ({pages.length})</strong>
          <button
            onClick={() => {
              const id = `page-${pages.length + 1}-${Date.now().toString(36).slice(-3)}`;
              addPage({
                id,
                name: `Page ${pages.length + 1}`,
                width: 720,
                height: 480,
                background: '#ffffff',
                children: [],
              });
              setActivePage(id);
            }}
          >
            + 新页
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {pages.map(p => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '6px 8px',
                borderRadius: 4,
                cursor: 'pointer',
                border: p.id === activePageId ? '1px solid var(--yd-accent)' : '1px solid var(--yd-border)',
              }}
              onClick={() => setActivePage(p.id)}
            >
              <span>{p.name || p.id}</span>
              {pages.length > 1 && (
                <button
                  onClick={e => {
                    e.stopPropagation();
                    removePage(p.id);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <strong style={{ display: 'block', marginBottom: 8 }}>
          图层 ({activePage?.children.length ?? 0})
        </strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {(activePage?.children ?? []).map(el => (
            <div
              key={el.id}
              onClick={() => select([el.id])}
              style={{
                padding: '6px 8px',
                borderRadius: 4,
                cursor: 'pointer',
                border: selectionIds.includes(el.id)
                  ? '1px solid var(--yd-accent)'
                  : '1px solid var(--yd-border)',
              }}
            >
              {el.type} · {el.id} {el.locked ? '🔒' : ''}
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 'auto', opacity: 0.75, fontSize: 12 }}>
        <div>Revision: {revision}</div>
        <div style={{ marginTop: 4, wordBreak: 'break-word' }}>
          已注册插件 ({installed.length}): {installed.join(', ')}
        </div>
      </div>
    </aside>
  );
}

export const App: React.FC = () => {
  const [mode, setMode] = useState<EditorThemeMode>('light');
  const [toggles, setToggles] = useState<PluginToggles>({
    history: true,
    guidelines: true,
    ruler: false,
    imageStroke: true,
    imageFilters: true,
  });

  const [editor, setEditor] = useState<HeadlessEditor | null>(null);

  useEffect(() => {
    const plugins = [customSelectionStylePlugin];
    if (toggles.guidelines) plugins.push(createGuidelinesPlugin());
    if (toggles.ruler) plugins.push(createRulerPlugin());
    if (toggles.imageStroke) plugins.push(createImageStrokePlugin());
    if (toggles.imageFilters) plugins.push(createImageFiltersPlugin());

    const instance = createEditor({
      width: 720,
      height: 480,
      background: '#ffffff',
      renderer: new FabricRenderer({ width: 720, height: 480 }),
      defaultPlugins: { history: toggles.history },
      plugins,
    });
    instance.commands.addRect({ id: 'rect-1', x: 80, y: 80, width: 160, height: 100, fill: '#2563eb' });
    instance.commands.addRect({ id: 'rect-2', x: 300, y: 140, width: 140, height: 100, fill: '#10b981' });
    setEditor(instance);

    return () => {
      void instance.destroy();
    };
  }, [toggles]);

  const handleTogglePlugin = (key: keyof PluginToggles) => {
    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (!editor) return null;

  return (
    <EditorThemeScope
      preset="default"
      mode={mode}
      style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--yd-bg)' }}
    >
      <EditorProvider editor={editor}>
        <Toolbar
          mode={mode}
          onToggleMode={() => setMode(m => (m === 'light' ? 'dark' : 'light'))}
          historyEnabled={toggles.history}
        />
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          <Sidebar toggles={toggles} onTogglePlugin={handleTogglePlugin} />
          <main
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: mode === 'dark' ? '#09090b' : '#f4f4f5',
            }}
          >
            <EditorCanvas
              style={{
                width: 720,
                height: 480,
                boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                border: '1px solid var(--yd-border)',
              }}
            />
          </main>
        </div>
      </EditorProvider>
    </EditorThemeScope>
  );
};
