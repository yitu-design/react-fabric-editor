import React from 'react';
import {
  SHAPE_PRESETS,
  getShapePreview,
  getSupportedStyles,
  type FlipDirection,
  type Paint,
  type RectElement,
  type ShadowStyle,
  type ShapeElement,
  type ShapeGeometry,
  type StyleKey,
  type StylePatch,
} from '@ydesign/core/headless';
import { useCommand, useSelection } from '@ydesign/react-editor/hooks';
import { PaintEditor, parseColor, toCssColor } from './PaintEditor';
import { Popover } from './Popover';

const DEFAULT_SHADOW: ShadowStyle = { color: 'rgba(0, 0, 0, 0.45)', blur: 25, offsetX: 15, offsetY: 15 };

/** 单位为描边宽度的倍数 */
const DASHES: ReadonlyArray<[string, number[] | null]> = [
  ['实线', null],
  ['长虚线', [4, 1]],
  ['虚线', [2, 1]],
  ['点线', [1, 1]],
];

const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 };

interface SliderProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}

function Slider({ label, value, min = 0, max, onChange }: SliderProps) {
  return (
    <label style={rowStyle}>
      <span style={{ width: 56 }}>{label}</span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={Math.min(max, value)}
        onChange={e => onChange(Number(e.target.value))}
        style={{ flex: 1, minWidth: 0 }}
      />
      <span style={{ width: 32, textAlign: 'right' }}>{Math.round(value)}</span>
    </label>
  );
}

/** 选区中第一个支持该样式的元素，用于显示当前值 */
function useStyleTarget(key: StyleKey) {
  const { elements } = useSelection();
  return elements.find(el => getSupportedStyles(el).includes(key));
}

const useSetStyle = () => useCommand<[StylePatch], void>('setSelectionStyle');

export function FlipControl({ disabled }: { disabled?: boolean }) {
  const { elements } = useSelection();
  const flip = useCommand<[FlipDirection], void>('flipSelection');
  return (
    <Popover label="翻转" disabled={disabled || elements.every(el => el.locked)}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        <button onClick={() => flip('horizontal')}>水平翻转</button>
        <button onClick={() => flip('vertical')}>垂直翻转</button>
      </div>
    </Popover>
  );
}

export function ShadowControl() {
  const target = useStyleTarget('shadow');
  const setStyle = useSetStyle();
  const shadow = target?.shadow;
  const update = (patch: Partial<ShadowStyle>) => setStyle({ shadow: { ...(shadow ?? DEFAULT_SHADOW), ...patch } });
  const color = parseColor((shadow ?? DEFAULT_SHADOW).color);

  return (
    <Popover label="投影" disabled={!target}>
      <label style={rowStyle}>
        <input type="checkbox" checked={Boolean(shadow)} onChange={e => setStyle({ shadow: e.target.checked ? DEFAULT_SHADOW : null })} />
        启用投影
      </label>
      {shadow && (
        <>
          <label style={rowStyle}>
            <span style={{ width: 56 }}>颜色</span>
            <input
              type="color"
              aria-label="投影颜色"
              value={color.hex}
              onChange={e => update({ color: toCssColor({ ...color, hex: e.target.value }) })}
            />
          </label>
          <Slider label="不透明度" max={100} value={color.alpha * 100} onChange={v => update({ color: toCssColor({ ...color, alpha: v / 100 }) })} />
          <Slider label="模糊" max={100} value={shadow.blur} onChange={blur => update({ blur })} />
          <Slider label="水平偏移" min={-100} max={100} value={shadow.offsetX} onChange={offsetX => update({ offsetX })} />
          <Slider label="垂直偏移" min={-100} max={100} value={shadow.offsetY} onChange={offsetY => update({ offsetY })} />
        </>
      )}
    </Popover>
  );
}

/** 形状网格：插入或替换共用 */
export function ShapeGrid({ onPick }: { onPick: (geometry: ShapeGeometry, aspect: number) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
      {SHAPE_PRESETS.map(preset => {
        const { viewBox, d } = getShapePreview(preset.geometry);
        return (
          <button
            key={preset.id}
            title={preset.name}
            aria-label={preset.name}
            onClick={() => onPick(preset.geometry, preset.aspect ?? 1)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '6px 4px',
              cursor: 'pointer',
            }}
          >
            <svg width={26} height={26} viewBox={`0 0 ${viewBox[0]} ${viewBox[1]}`} aria-hidden>
              <path d={d} fill="currentColor" opacity={0.75} />
            </svg>
            <span style={{ fontSize: 11 }}>{preset.name}</span>
          </button>
        );
      })}
    </div>
  );
}

/** 选中图形时的填充、描边、圆角、替换形状；多选时统一修改，显示第一个图形的值 */
export function ShapeStyleBar() {
  const setStyle = useSetStyle();
  const replaceShape = useCommand<[ShapeGeometry], void>('replaceShape');
  const shape = useStyleTarget('fill') as RectElement | ShapeElement | undefined;
  if (!shape) return null;

  const supported = getSupportedStyles(shape);
  const strokeWidth = shape.strokeWidth ?? 0;
  const maxRadius = Math.round(Math.min(shape.width * shape.scaleX, shape.height * shape.scaleY) / 2);
  const stroke: Paint = shape.stroke ?? '#000000';

  return (
    <>
      <Popover label="填充">
        <PaintEditor name="填充" value={shape.fill} onChange={fill => setStyle({ fill })} />
      </Popover>
      {supported.includes('stroke') && (
        <Popover label="描边">
          <div style={rowStyle}>
            <button aria-pressed={strokeWidth === 0} onClick={() => setStyle({ strokeWidth: 0 })}>
              无
            </button>
            {DASHES.map(([label, strokeDash]) => (
              <button
                key={label}
                aria-pressed={strokeWidth > 0 && String(shape.strokeDash ?? '') === String(strokeDash ?? '')}
                onClick={() => setStyle({ strokeDash, strokeWidth: strokeWidth || 10 })}
              >
                {label}
              </button>
            ))}
          </div>
          <Slider label="描边宽度" max={100} value={strokeWidth} onChange={v => setStyle({ strokeWidth: v })} />
          {strokeWidth > 0 && <PaintEditor name="描边" value={stroke} onChange={next => setStyle({ stroke: next })} />}
        </Popover>
      )}
      {supported.includes('cornerRadius') && shape.type === 'rect' && (
        <Popover label="圆角">
          <Slider label="圆角大小" max={maxRadius} value={shape.rx ?? 0} onChange={v => setStyle({ cornerRadius: v })} />
        </Popover>
      )}
      {shape.type === 'shape' && (
        <Popover label="替换形状">
          <ShapeGrid onPick={geometry => replaceShape(geometry)} />
        </Popover>
      )}
    </>
  );
}
