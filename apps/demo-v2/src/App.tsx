import React, { useEffect, useState } from 'react';
import { createEditor, createFabricEffectsPlugin, getSupportedStyles, type HeadlessEditor, type LineElement, type ShapeGeometry, type TextElement } from '@ydesign/core/headless';
import {
  FabricRenderer,
  createCustomPlugin,
  createDrawPlugin,
  createGuidelinesPlugin,
  createImageCropPlugin,
  createImageFiltersPlugin,
  createImageStrokePlugin,
  createInpaintPlugin,
  createResizePlugin,
  createRulerPlugin,
  createShapeControlsPlugin,
  createWorkareaPlugin,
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
import { OpacityControl, PositionPanel } from './components/ArrangeControls';
import { BackgroundControls } from './components/BackgroundControls';
import { ImportExportControls } from './components/ImportExportControls';
import { Popover } from './components/Popover';
import { DrawControl, FlipControl, LineStyleBar, ShadowControl, ShapeGrid, ShapeStyleBar } from './components/StyleControls';
import { TextStyleBar } from './components/TextControls';
import { ZoomBar } from './components/ZoomBar';
import { FONT_CATALOG } from './fonts';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const DEMO_IMAGE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38bdf8"/>
        <stop offset="100%" stop-color="#fde68a"/>
      </linearGradient>
    </defs>
    <rect width="240" height="160" fill="url(#sky)"/>
    <circle cx="185" cy="42" r="22" fill="#f97316"/>
    <polygon points="0,160 85,68 165,160" fill="#15803d"/>
    <polygon points="90,160 170,82 240,160" fill="#166534"/>
  </svg>`
)}`;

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
  custom: boolean;
  resize: boolean;
  guidelines: boolean;
  ruler: boolean;
  imageCrop: boolean;
  imageStroke: boolean;
  imageFilters: boolean;
  inpaint: boolean;
}

function Toolbar({ mode, onToggleMode, toggles }: { mode: EditorThemeMode; onToggleMode: () => void; toggles: PluginToggles }) {
  const editor = useEditor();
  const { selectionIds, elements, angle } = useSelection();
  const cropping = useEditorState(s => Boolean(s.session.overlay?.croppingElementId));
  const { canUndo, canRedo, undo, redo } = useHistory();
  const addRect = useCommand('addRect');
  const addShape = useCommand('addShape');
  const addText = useCommand('addText');
  const addImage = useCommand('addImage');
  const selectAll = useCommand('selectAll');
  const rotateSelection = useCommand('rotateSelection');
  const lockSelection = useCommand('lockSelection');
  const unlockSelection = useCommand('unlockSelection');
  const groupSelection = useCommand('groupSelection');
  const ungroupSelection = useCommand('ungroupSelection');
  const duplicateSelection = useCommand('duplicateSelection');
  const deleteSelection = useCommand('deleteSelection');
  const applyImageStroke = useCommand('applyImageStroke');
  const applyImageFilters = useCommand('applyImageFilters');
  const startInpaint = useCommand('startInpaint');
  const stopInpaint = useCommand('stopInpaint');
  const setInpaintMode = useCommand('setInpaintMode');
  const exportInpaint = useCommand('exportInpaint');
  const applyInpaintResult = useCommand('applyInpaintResult');
  const [inpainting, setInpainting] = useState(false);
  const setImageMask = useCommand<[ShapeGeometry | null], void>('setImageMask');
  const cropSelectedImagesToSquare = useCommand('cropSelectedImagesToSquare');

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

  const handleAddShape = (geometry: ShapeGeometry, aspect: number) => {
    const id = `shape-${Date.now().toString(36)}`;
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const height = 120;
    const width = Math.round(height * aspect);
    addShape({
      id,
      geometry,
      x: 80 + Math.floor(Math.random() * 240),
      y: 80 + Math.floor(Math.random() * 160),
      width,
      height,
      fill: color,
    });
    editor.select([id]);
  };

  const handleAddText = () => {
    const id = `text-${Date.now().toString(36)}`;
    addText({
      id,
      text: '双击编辑文字',
      x: 100 + Math.floor(Math.random() * 200),
      y: 80 + Math.floor(Math.random() * 140),
      width: 240,
      fontSize: 32,
      fill: '#111827',
    });
    editor.select([id]);
  };

  const handleAddImage = () => {
    const id = `img-${Date.now().toString(36)}`;
    addImage({
      id,
      src: DEMO_IMAGE_SVG,
      x: 100 + Math.floor(Math.random() * 200),
      y: 80 + Math.floor(Math.random() * 140),
      width: 200,
      height: 134,
    });
    editor.select([id]);
  };

  const isLocked = elements.length > 0 && elements.every(e => e.locked);
  const selectedImage = elements.length === 1 && elements[0].type === 'image' ? elements[0] : null;
  const selectedText = elements.every(el => el.type === 'text') ? (elements[0] as TextElement | undefined) : undefined;
  const line = elements.every(el => el.type === 'line') ? (elements[0] as LineElement | undefined) : undefined;
  const hasShape = Boolean(line) || Boolean(selectedText) || elements.some(el => getSupportedStyles(el).includes('fill'));

  return (
    <div style={{ borderBottom: '1px solid var(--yd-border)', background: 'var(--yd-bg)', color: 'var(--yd-fg)' }}>
      {/* 开关类按钮的开启状态 */}
      <style>{`button[aria-pressed='true'] { background: var(--yd-accent); color: #fff; border: 1px solid var(--yd-accent); border-radius: 4px; }`}</style>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
          padding: '10px 16px',
        }}
      >
        <strong style={{ marginRight: 8 }}>YDesign v2（独立 Demo）</strong>
        <button onClick={handleAddRect}>+ 添加矩形</button>
        <Popover label="+ 添加形状">
          <ShapeGrid onPick={handleAddShape} />
        </Popover>
        <DrawControl />
        <button onClick={handleAddText}>+ 添加文字</button>
        <button onClick={handleAddImage}>+ 添加图片</button>
        <button onClick={() => selectAll()}>全选 (⌘A)</button>
        <button onClick={() => undo()} disabled={!toggles.history || !canUndo}>
          撤销 (⌘Z)
        </button>
        <button onClick={() => redo()} disabled={!toggles.history || !canRedo}>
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
        <PositionPanel />
        <OpacityControl />
        <FlipControl disabled={cropping} />
        <ShadowControl />
        <button onClick={() => duplicateSelection()} disabled={selectionIds.length === 0}>
          复制 (⌘D)
        </button>
        <button onClick={() => (isLocked ? unlockSelection() : lockSelection())} disabled={selectionIds.length === 0}>
          {isLocked ? '解锁' : '锁定'}
        </button>
        <button onClick={() => groupSelection()} disabled={selectionIds.length < 2}>
          组合
        </button>
        <button onClick={() => ungroupSelection()} disabled={!(elements.length === 1 && elements[0].type === 'group')}>
          解组
        </button>
        <button onClick={() => deleteSelection()} disabled={selectionIds.length === 0}>
          删除 (⌫)
        </button>
        <span style={{ opacity: 0.3 }}>|</span>
        <ImportExportControls />
        <button onClick={onToggleMode}>实例主题：{mode === 'light' ? '切暗色' : '切亮色'}</button>
      </div>

      <div
        style={{
          height: 36,
          flexShrink: 0,
          boxSizing: 'border-box',
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          padding: '0 16px',
          borderTop: '1px solid var(--yd-border)',
          fontSize: 13,
          whiteSpace: 'nowrap',
          // 含弹出面板的工具栏不能被裁掉
          overflowX: hasShape || selectedImage ? 'visible' : 'auto',
          overflowY: hasShape || selectedImage ? 'visible' : 'hidden',
        }}
      >
        <strong>{selectedText ? '文字样式：' : hasShape ? '图形样式：' : '图片效果：'}</strong>
        {selectedText ? (
          <TextStyleBar text={selectedText} />
        ) : line ? (
          <LineStyleBar line={line} />
        ) : hasShape ? (
          <ShapeStyleBar />
        ) : selectedImage ? (
          <>
            <span>描边</span>
            <button disabled={!toggles.imageStroke} onClick={() => applyImageStroke(selectedImage.id, '#000000', 0)}>
              无描边
            </button>
            <button disabled={!toggles.imageStroke} onClick={() => applyImageStroke(selectedImage.id, '#ef4444', 6)}>
              红 6px
            </button>
            <button disabled={!toggles.imageStroke} onClick={() => applyImageStroke(selectedImage.id, '#2563eb', 10)}>
              蓝 10px
            </button>
            <span style={{ opacity: 0.3 }}>|</span>
            <span>滤镜</span>
            <button disabled={!toggles.imageFilters} onClick={() => applyImageFilters(selectedImage.id, [])}>
              原图
            </button>
            <button disabled={!toggles.imageFilters} onClick={() => applyImageFilters(selectedImage.id, [{ type: 'Grayscale' }])}>
              黑白
            </button>
            <button disabled={!toggles.imageFilters} onClick={() => applyImageFilters(selectedImage.id, [{ type: 'Sepia' }])}>
              复古
            </button>
            <button disabled={!toggles.imageFilters} onClick={() => applyImageFilters(selectedImage.id, [{ type: 'Blur', blur: 0.35 }])}>
              模糊
            </button>
            <button disabled={!toggles.imageFilters} onClick={() => applyImageFilters(selectedImage.id, [{ type: 'Invert' }])}>
              反相
            </button>
            <button disabled={!toggles.imageFilters} onClick={() => applyImageFilters(selectedImage.id, [{ type: 'Brightness', brightness: 0.15 }])}>
              提亮
            </button>
            <span style={{ opacity: 0.3 }}>|</span>
            <span>消除笔</span>
            <button
              disabled={!toggles.inpaint}
              onClick={() => {
                if (inpainting) {
                  stopInpaint();
                  setInpainting(false);
                } else if (startInpaint(selectedImage.id)) {
                  setInpainting(true);
                  setInpaintMode('brush');
                }
              }}
            >
              {inpainting ? '退出消除笔' : '消除笔'}
            </button>
            <button disabled={!toggles.inpaint || !inpainting} onClick={() => setInpaintMode('rect')}>
              框选
            </button>
            <button
              disabled={!toggles.inpaint || !inpainting}
              onClick={async () => {
                const payload = await exportInpaint();
                if (payload?.image) applyInpaintResult(payload.image);
                setInpainting(false);
              }}
            >
              应用消除结果
            </button>
            <span style={{ opacity: 0.3 }}>|</span>
            <span>裁剪</span>
            <button
              disabled={!toggles.imageCrop}
              onClick={() => {
                if (cropping) {
                  editor.commands.finishImageCrop?.();
                } else {
                  editor.commands.startImageCrop?.(selectedImage.id);
                }
              }}
            >
              {cropping ? '完成裁剪' : '裁剪图片 (或双击)'}
            </button>
            <button disabled={!toggles.imageCrop || !(selectedImage as any).crop} onClick={() => editor.commands.resetImageCrop?.(selectedImage.id)}>
              重置裁剪
            </button>
            <span style={{ opacity: 0.3 }}>|</span>
            <Popover label="蒙版">
              {close => (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    aria-pressed={!(selectedImage as any).mask}
                    onClick={() => {
                      setImageMask(null);
                      close();
                    }}
                  >
                    无蒙版
                  </button>
                  <ShapeGrid
                    onPick={(geometry, _aspect, id) => {
                      if (id === 'circle') cropSelectedImagesToSquare();
                      setImageMask(geometry);
                      close();
                    }}
                  />
                </div>
              )}
            </Popover>
          </>
        ) : (
          <span style={{ opacity: 0.55 }}>选中图片或图形后可在此调整样式</span>
        )}
      </div>
    </div>
  );
}

function Sidebar({ toggles, onTogglePlugin }: { toggles: PluginToggles; onTogglePlugin: (key: keyof PluginToggles) => void }) {
  const editor = useEditor();
  const { pages, activePageId, setActivePage, addPage, removePage } = usePages();
  const { selectionIds, select } = useSelection();
  const updatePage = useCommand('updatePage');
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
            ['custom', 'Fabric 插件：自定义控件 / Shift 10°旋转'],
            ['resize', 'Fabric 插件：画板四边拖拽 (resize)'],
            ['guidelines', 'Fabric 插件：对齐参考线'],
            ['ruler', 'Fabric 插件：画布标尺'],
            ['imageCrop', 'Fabric 插件：图片裁剪'],
            ['imageStroke', 'Fabric 插件：图片描边'],
            ['imageFilters', 'Fabric 插件：图片滤镜'],
            ['inpaint', 'Fabric 插件：消除笔'],
          ] as Array<[keyof PluginToggles, string]>
        ).map(([key, label]) => (
          <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, cursor: 'pointer' }}>
            <input type="checkbox" checked={toggles[key]} onChange={() => onTogglePlugin(key)} />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {activePage && (
        <div>
          <strong style={{ display: 'block', marginBottom: 8 }}>画布设置 (Workarea)</strong>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>宽</span>
              <input
                type="number"
                min={100}
                max={4000}
                value={activePage.width}
                onChange={e => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val) && val >= 100) updatePage({ width: val });
                }}
                style={{ width: 68 }}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>高</span>
              <input
                type="number"
                min={100}
                max={4000}
                value={activePage.height}
                onChange={e => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val) && val >= 100) updatePage({ height: val });
                }}
                style={{ width: 68 }}
              />
            </label>
          </div>
          <BackgroundControls />
        </div>
      )}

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
        <strong style={{ display: 'block', marginBottom: 8 }}>图层 ({activePage?.children.length ?? 0})</strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {/* 文档按自下而上存储；列表与设计工具习惯一致，最上层排在最前 */}
          {[...(activePage?.children ?? [])].reverse().map(el => (
            <div
              key={el.id}
              onClick={() => select([el.id])}
              style={{
                padding: '6px 8px',
                borderRadius: 4,
                cursor: 'pointer',
                border: selectionIds.includes(el.id) ? '1px solid var(--yd-accent)' : '1px solid var(--yd-border)',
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
          已注册插件 ({installed.length}):{' '}
          {installed.map(item => (
            <span key={item} style={{ display: 'inline-block', marginRight: 4, background: '#f0f0f0', padding: '2px 4px', borderRadius: 4 }}>{item}</span>
          ))}
        </div>
      </div>
    </aside>
  );
}

export const App: React.FC = () => {
  const [mode, setMode] = useState<EditorThemeMode>('light');
  const [toggles, setToggles] = useState<PluginToggles>({
    history: true,
    custom: true,
    resize: true,
    guidelines: true,
    ruler: true,
    imageCrop: true,
    imageStroke: true,
    imageFilters: true,
    inpaint: true,
  });

  const [editor, setEditor] = useState<HeadlessEditor | null>(null);

  useEffect(() => {
    const plugins = [createWorkareaPlugin(), createDrawPlugin(), createShapeControlsPlugin(), customSelectionStylePlugin, createFabricEffectsPlugin()];
    if (toggles.custom) plugins.push(createCustomPlugin());
    if (toggles.resize) plugins.push(createResizePlugin());
    if (toggles.guidelines) plugins.push(createGuidelinesPlugin());
    if (toggles.ruler) plugins.push(createRulerPlugin());
    if (toggles.imageCrop) plugins.push(createImageCropPlugin());
    if (toggles.imageStroke) plugins.push(createImageStrokePlugin());
    if (toggles.imageFilters) plugins.push(createImageFiltersPlugin());
    if (toggles.inpaint) plugins.push(createInpaintPlugin());

    const instance = createEditor({
      width: 720,
      height: 480,
      background: '#ffffff',
      renderer: new FabricRenderer(),
      defaultPlugins: { history: toggles.history, fonts: { catalog: FONT_CATALOG } },
      plugins,
    });
    instance.commands.addRect({ id: 'rect-1', x: 80, y: 80, width: 160, height: 100, fill: '#2563eb' });
    instance.commands.addImage({ id: 'img-1', src: DEMO_IMAGE_SVG, x: 300, y: 120, width: 200, height: 134 });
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
    <EditorThemeScope preset="default" mode={mode} style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--yd-bg)' }}>
      <EditorProvider editor={editor}>
        <Toolbar mode={mode} onToggleMode={() => setMode(m => (m === 'light' ? 'dark' : 'light'))} toggles={toggles} />
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          <Sidebar toggles={toggles} onTogglePlugin={handleTogglePlugin} />
          <main
            style={{
              flex: 1,
              position: 'relative',
              overflow: 'hidden',
              background: mode === 'dark' ? '#09090b' : '#f4f4f5',
            }}
          >
            <EditorCanvas
              style={{
                width: '100%',
                height: '100%',
              }}
            />
            <ZoomBar />
          </main>
        </div>
      </EditorProvider>
    </EditorThemeScope>
  );
};
