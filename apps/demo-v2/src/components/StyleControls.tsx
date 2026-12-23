import React from 'react';
import {
  SHAPE_PARAM_RANGE,
  SHAPE_PRESETS,
  getShapePreview,
  getSupportedStyles,
  resolveStrokeAlign,
  type DrawTool,
  type FlipDirection,
  type ImageElement,
  type LineElement,
  type LineMarker,
  type Paint,
  type RectElement,
  type ShadowStyle,
  type ShapeElement,
  type ShapeGeometry,
  type ShapeGeometryPatch,
  type StrokeAlign,
  type StrokeCap,
  type StrokeJoin,
  type StyleKey,
  type StylePatch,
} from '@ydesign/core/headless';
import { useCommand, useEditorState, useSelection } from '@ydesign/react-editor/hooks';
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

const ALIGNS: ReadonlyArray<[string, StrokeAlign]> = [
  ['内部', 'inside'],
  ['居中', 'center'],
  ['外部', 'outside'],
];

function StrokeAlignButtons({ value, onChange }: { value: StrokeAlign; onChange: (align: StrokeAlign) => void }) {
  return (
    <div style={rowStyle}>
      <span style={{ width: 56 }}>位置</span>
      {ALIGNS.map(([label, align]) => (
        <button key={align} aria-pressed={value === align} aria-label={`描边${label}`} onClick={() => onChange(align)}>
          {label}
        </button>
      ))}
    </div>
  );
}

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
export function ShapeGrid({ onPick }: { onPick: (geometry: ShapeGeometry, aspect: number, id: string) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
      {SHAPE_PRESETS.map(preset => {
        const { viewBox, d } = getShapePreview(preset.geometry);
        return (
          <button
            key={preset.id}
            title={preset.name}
            aria-label={preset.name}
            onClick={() => onPick(preset.geometry, preset.aspect ?? 1, preset.id)}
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

const DRAW_LINES: ReadonlyArray<[string, DrawTool]> = [
  ['直线', { type: 'line' }],
  ['箭头', { type: 'line', style: { endMarker: 'triangle' } }],
  ['矩形', { type: 'rect' }],
];

/** 选择工具后在画布上拖拽绘制；绘制中再次点击可取消 */
export function DrawControl() {
  const drawing = useEditorState(s => Boolean(s.session.overlay?.drawing));
  const startDrawing = useCommand<[DrawTool], void>('startDrawing');
  const cancelDrawing = useCommand<[], void>('cancelDrawing');
  if (drawing) {
    return (
      <button aria-pressed onClick={() => cancelDrawing()} title="Shift 锁定比例，Alt 从中心绘制，Esc 取消">
        取消绘制 (Esc)
      </button>
    );
  }
  return (
    <Popover label="绘制">
      {close => {
        const pick = (tool: DrawTool) => {
          close();
          startDrawing(tool);
        };
        return (
          <>
            <div style={{ ...rowStyle, whiteSpace: 'normal', opacity: 0.7, fontSize: 12 }}>
              在画布上拖出图形。Shift 锁定比例，Alt 从中心展开，单击插入默认大小。
            </div>
            <div style={{ ...rowStyle, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {DRAW_LINES.map(([label, tool]) => (
                <button key={label} onClick={() => pick(tool)}>
                  {label}
                </button>
              ))}
            </div>
            <ShapeGrid onPick={(geometry, aspect) => pick({ type: 'shape', geometry, aspect })} />
          </>
        );
      }}
    </Popover>
  );
}

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: ReadonlyArray<[T, string]>; onChange: (value: T) => void }) {
  return (
    <label style={rowStyle}>
      <span style={{ width: 56 }}>{label}</span>
      <select aria-label={label} value={value} onChange={e => onChange(e.target.value as T)} style={{ flex: 1 }}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

const CAPS: ReadonlyArray<[StrokeCap, string]> = [
  ['butt', '平头'],
  ['round', '圆头'],
  ['square', '方头'],
];
const JOINS: ReadonlyArray<[StrokeJoin, string]> = [
  ['miter', '尖角'],
  ['round', '圆角'],
  ['bevel', '斜角'],
];
const MARKERS: ReadonlyArray<[LineMarker, string]> = [
  ['none', '无'],
  ['arrow', '箭头'],
  ['triangle', '实心箭头'],
  ['circle', '圆点'],
];

/** 边数、角数、内径：仅显示当前图形具有的参数 */
function ShapeParams({ geometry }: { geometry: ShapeGeometry }) {
  const update = useCommand<[ShapeGeometryPatch], void>('updateShapeGeometry');
  if (geometry.kind !== 'polygon' && geometry.kind !== 'star') return null;
  const { sides, points, innerRatio } = SHAPE_PARAM_RANGE;
  return (
    <Popover label="图形参数">
      {geometry.kind === 'polygon' ? (
        <Slider label="边数" min={sides.min} max={sides.max} value={geometry.sides} onChange={v => update({ sides: v })} />
      ) : (
        <>
          <Slider label="角数" min={points.min} max={points.max} value={geometry.points} onChange={v => update({ points: v })} />
          <Slider
            label="内径 %"
            min={innerRatio.min * 100}
            max={innerRatio.max * 100}
            value={geometry.innerRatio * 100}
            onChange={v => update({ innerRatio: v / 100 })}
          />
        </>
      )}
    </Popover>
  );
}

/** 选中直线时的颜色、粗细、虚线与端点 */
export function LineStyleBar({ line }: { line: LineElement }) {
  const setStyle = useSetStyle();
  const swap = useCommand<[], void>('swapLineMarkers');
  const color = parseColor(line.stroke);
  return (
    <>
      <Popover label="线条">
        <div style={rowStyle}>
          {DASHES.map(([label, strokeDash]) => (
            <button key={label} aria-pressed={String(line.strokeDash ?? '') === String(strokeDash ?? '')} onClick={() => setStyle({ strokeDash })}>
              {label}
            </button>
          ))}
        </div>
        <label style={rowStyle}>
          <span style={{ width: 56 }}>颜色</span>
          <input type="color" aria-label="线条颜色" value={color.hex} onChange={e => setStyle({ stroke: toCssColor({ ...color, hex: e.target.value }) })} />
        </label>
        <Slider label="线条粗细" min={1} max={60} value={line.strokeWidth} onChange={strokeWidth => setStyle({ strokeWidth })} />
        <Select label="线头" value={line.strokeCap ?? 'butt'} options={CAPS} onChange={strokeCap => setStyle({ strokeCap })} />
      </Popover>
      <Popover label="端点">
        <Select label="起点" value={line.startMarker ?? 'none'} options={MARKERS} onChange={startMarker => setStyle({ startMarker })} />
        <Select label="终点" value={line.endMarker ?? 'none'} options={MARKERS} onChange={endMarker => setStyle({ endMarker })} />
        <button onClick={() => swap()}>交换两端</button>
      </Popover>
    </>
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
          {strokeWidth > 0 && supported.includes('strokeAlign') && (
            <StrokeAlignButtons value={resolveStrokeAlign(shape)} onChange={strokeAlign => setStyle({ strokeAlign })} />
          )}
          {strokeWidth > 0 && <Select label="拐角" value={shape.strokeJoin ?? 'miter'} options={JOINS} onChange={strokeJoin => setStyle({ strokeJoin })} />}
          {strokeWidth > 0 && shape.strokeDash && (
            <Select label="线头" value={shape.strokeCap ?? 'butt'} options={CAPS} onChange={strokeCap => setStyle({ strokeCap })} />
          )}
          {strokeWidth > 0 && <PaintEditor name="描边" value={stroke} onChange={next => setStyle({ stroke: next })} />}
        </Popover>
      )}
      {supported.includes('cornerRadius') && shape.type === 'rect' && (
        <Popover label="圆角">
          <Slider label="圆角大小" max={maxRadius} value={shape.rx ?? 0} onChange={v => setStyle({ cornerRadius: v })} />
        </Popover>
      )}
      {shape.type === 'shape' && <ShapeParams geometry={shape.geometry} />}
      {shape.type === 'shape' && (
        <Popover label="替换形状">
          <ShapeGrid onPick={geometry => replaceShape(geometry)} />
        </Popover>
      )}
    </>
  );
}

/** 选中图片时的描边位置与圆角 */
export function ImageStyleBar() {
  const setStyle = useSetStyle();
  const image = useStyleTarget('stroke') as ImageElement | undefined;
  if (!image || image.type !== 'image') return null;

  const strokeWidth = image.strokeWidth ?? 0;
  const maxRadius = Math.round(Math.min(image.width * image.scaleX, image.height * image.scaleY) / 2);
  const stroke: Paint = image.stroke ?? '#000000';

  return (
    <>
      <Popover label="描边">
        <div style={rowStyle}>
          <button aria-pressed={strokeWidth === 0} onClick={() => setStyle({ strokeWidth: 0 })}>
            无
          </button>
          {DASHES.map(([label, strokeDash]) => (
            <button
              key={label}
              aria-pressed={strokeWidth > 0 && String(image.strokeDash ?? '') === String(strokeDash ?? '')}
              onClick={() => setStyle({ strokeDash, strokeWidth: strokeWidth || 10 })}
            >
              {label}
            </button>
          ))}
        </div>
        <Slider label="描边宽度" max={100} value={strokeWidth} onChange={v => setStyle({ strokeWidth: v })} />
        {strokeWidth > 0 && <StrokeAlignButtons value={resolveStrokeAlign(image)} onChange={strokeAlign => setStyle({ strokeAlign })} />}
        {strokeWidth > 0 && <PaintEditor name="描边" value={stroke} onChange={next => setStyle({ stroke: next })} />}
      </Popover>
      <Popover label="圆角">
        <Slider label="圆角大小" max={maxRadius} value={image.rx ?? 0} onChange={v => setStyle({ cornerRadius: v })} />
      </Popover>
    </>
  );
}
