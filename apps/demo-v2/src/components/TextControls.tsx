import React, { useEffect, useState } from 'react';
import { getTextStyle, isTextToggleOn, type FontOption, type Paint, type TextElement, type TextStylePatch, type TextToggle } from '@ydesign/core/headless';
import { useCommand, useEditorState } from '@ydesign/react-editor/hooks';
import { PaintEditor } from './PaintEditor';
import { Popover } from './Popover';

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  /** 选中的文字取值不一致 */
  mixed?: boolean;
  onChange: (value: number) => void;
}

/** 输入过程中允许暂时超出范围（如先输入 1 再输入 12），只提交有效数值，失焦后恢复显示当前值 */
function NumberField({ label, value, min, max, mixed = false, onChange }: NumberFieldProps) {
  const shown = mixed ? '' : String(Math.round(value * 10) / 10);
  const [draft, setDraft] = useState(shown);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(shown);
  }, [shown, focused]);
  return (
    <input
      type="number"
      aria-label={label}
      min={min}
      max={max}
      placeholder={mixed ? '混合' : undefined}
      value={draft}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={e => {
        setDraft(e.target.value);
        const next = Number(e.target.value);
        if (e.target.value !== '' && next >= min && next <= max) onChange(next);
      }}
      style={{ width: 58 }}
    />
  );
}

function SpacingRow({ label, ...field }: NumberFieldProps) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span>{label}</span>
        <NumberField label={label} {...field} />
      </div>
      <input
        type="range"
        aria-label={`${label}滑杆`}
        min={field.min}
        max={field.max}
        value={field.value}
        onChange={e => field.onChange(Number(e.target.value))}
        style={{ width: '100%' }}
      />
    </div>
  );
}

const TOGGLES: ReadonlyArray<[TextToggle, string, React.ReactNode]> = [
  ['bold', '粗体', <strong key="b">B</strong>],
  ['italic', '斜体', <em key="i">I</em>],
  ['underline', '下划线', <u key="u">U</u>],
  ['linethrough', '删除线', <s key="s">S</s>],
];

const ALIGNS: ReadonlyArray<[NonNullable<TextElement['textAlign']>, string]> = [
  ['left', '左对齐'],
  ['center', '居中'],
  ['right', '右对齐'],
  ['justify', '两端对齐'],
];

/** 以字体自身的样式显示名称；打开列表时才加载 */
function FontList({ current, onSelect }: { current: string; onSelect: (fontFamily: string) => void }) {
  const getFonts = useCommand<[], FontOption[]>('getFonts');
  const loadFont = useCommand<[string], Promise<void>>('loadFont');
  const [failed, setFailed] = useState<readonly string[]>([]);
  // 文档字体变化时刷新
  useEditorState(s => s.document.fonts);
  const fonts = getFonts();
  const families = fonts.map(font => font.fontFamily).join('\n');

  useEffect(() => {
    let active = true;
    for (const family of families.split('\n').filter(Boolean)) {
      loadFont(family).catch(() => active && setFailed(prev => (prev.includes(family) ? prev : [...prev, family])));
    }
    return () => {
      active = false;
    };
  }, [families]);

  return (
    <div role="listbox" aria-label="字体列表" style={{ display: 'grid', gap: 4, maxHeight: 280, overflow: 'auto' }}>
      {[{ fontFamily: 'sans-serif', name: '系统默认' }, ...fonts].map(({ fontFamily, name }) => (
        <button
          key={fontFamily}
          role="option"
          aria-selected={fontFamily === current}
          aria-pressed={fontFamily === current}
          onClick={() => onSelect(fontFamily)}
          style={{ textAlign: 'left', fontSize: 16, fontFamily: fontFamily === 'sans-serif' ? fontFamily : JSON.stringify(fontFamily) }}
        >
          {name}
          {failed.includes(fontFamily) && <small style={{ color: '#dc2626', fontFamily: 'sans-serif' }}>（加载失败）</small>}
        </button>
      ))}
    </div>
  );
}

/** 文字样式：编辑中选中部分文字时只改选中部分，否则修改全部选中的文字元素；显示第一个文字的值 */
export function TextStyleBar({ text }: { text: TextElement }) {
  const editing = useEditorState(s => s.session.overlay?.textEditing ?? null);
  const setStyle = useCommand<[TextStylePatch], void>('setTextStyle');
  const toggleStyle = useCommand<[TextToggle], void>('toggleTextStyle');
  const range = editing?.elementId === text.id ? editing : null;
  const snapshot = getTextStyle(text, range);
  const { style, mixed } = snapshot;
  const strokeMixed = mixed.includes('strokeWidth');
  const strokeOn = !strokeMixed && style.strokeWidth > 0;

  return (
    <div
      style={{ display: 'contents' }}
      // 点击按钮时不抢走文字输入框的焦点，可以接着打字
      onMouseDown={e => {
        if (!(e.target as HTMLElement).closest('input, select')) e.preventDefault();
      }}
    >
      <Popover label="颜色">
        <PaintEditor name="文字颜色" value={style.fill as Paint} onChange={fill => setStyle({ fill })} />
      </Popover>
      <Popover label="描边">
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <input
            type="checkbox"
            aria-label="启用描边"
            checked={strokeOn}
            onChange={e =>
              e.target.checked
                ? setStyle({ stroke: style.stroke ?? '#000000', strokeWidth: style.strokeWidth || 10 })
                : setStyle({ strokeWidth: 0 })
            }
          />
          启用描边
        </label>
        {(strokeOn || strokeMixed) && (
          <>
            <PaintEditor name="描边" value={style.stroke ?? '#000000'} onChange={stroke => setStyle({ stroke })} />
            <SpacingRow
              label="描边粗细"
              min={1}
              max={Math.max(10, Math.round(style.fontSize / 2))}
              value={style.strokeWidth}
              mixed={strokeMixed}
              onChange={strokeWidth => setStyle({ strokeWidth })}
            />
          </>
        )}
      </Popover>
      <Popover label="字体">
        {close => (
          <FontList
            current={mixed.includes('fontFamily') ? '' : style.fontFamily}
            onSelect={fontFamily => {
              setStyle({ fontFamily });
              close();
            }}
          />
        )}
      </Popover>
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        字号
        <NumberField label="字号" min={1} max={1000} value={style.fontSize} mixed={mixed.includes('fontSize')} onChange={fontSize => setStyle({ fontSize })} />
      </label>
      {TOGGLES.map(([toggle, name, icon]) => (
        <button key={toggle} title={name} aria-label={name} aria-pressed={isTextToggleOn(snapshot, toggle)} onClick={() => toggleStyle(toggle)}>
          {icon}
        </button>
      ))}
      <select aria-label="文字对齐" value={style.textAlign} onChange={e => setStyle({ textAlign: e.target.value as TextElement['textAlign'] })}>
        {ALIGNS.map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
      <button
        title="关闭后只在手动换行处断行"
        aria-pressed={style.splitByGrapheme}
        onClick={() => setStyle({ splitByGrapheme: !style.splitByGrapheme })}
      >
        自动换行
      </button>
      <Popover label="间距">
        <SpacingRow label="行高" min={50} max={250} value={Math.round(style.lineHeight * 100)} onChange={v => setStyle({ lineHeight: v / 100 })} />
        <SpacingRow label="字间距" min={-50} max={250} value={Math.round(style.charSpacing / 10)} onChange={v => setStyle({ charSpacing: v * 10 })} />
      </Popover>
      <span style={{ opacity: 0.6 }}>{range && range.start !== range.end ? '作用于选中的文字' : editing ? '拖选文字可单独设置样式' : '双击文字可编辑'}</span>
    </div>
  );
}
