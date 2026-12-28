import { normalizeAngle, type GradientPaint, type Paint } from './schema';

/**
 * 填充与页面背景的统一描述（纯数据，不依赖任何渲染引擎）：
 * - 纯色：CSS 颜色字符串，如 `#2563eb`、`rgba(255, 0, 0, 0.5)`、`transparent`
 * - 渐变：`GradientPaint`，线性角度约定为方向向量角（0° 左→右、90° 上→下、顺时针）
 *
 * 渲染引擎的渐变格式通过 `gradientToFabricOptions` / `normalizePaint` 互转，
 * 避免旧格式的 Fabric 序列化对象直接进入文档模型。
 */

export function isGradientPaint(paint: unknown): paint is GradientPaint {
  if (!paint || typeof paint !== 'object') return false;
  const g = paint as Partial<GradientPaint>;
  return (g.type === 'linear' || g.type === 'radial') && Array.isArray(g.stops);
}

const clamp01 = (value: number, fallback: number) =>
  Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;

/** 解析颜色的透明度（0 ~ 1）；无法解析的格式返回 null，按不透明处理 */
export function parseColorAlpha(color: string): number | null {
  const value = color.trim().toLowerCase();
  if (value === 'transparent') return 0;
  const hex = /^#([0-9a-f]+)$/.exec(value);
  if (hex) {
    const digits = hex[1];
    if (digits.length === 4) return parseInt(digits[3], 16) / 15;
    if (digits.length === 8) return parseInt(digits.slice(6), 16) / 255;
    if (digits.length === 3 || digits.length === 6) return 1;
    return null;
  }
  const fn = /^(?:rgb|rgba|hsl|hsla)\(([^)]+)\)$/.test(value) ? value : null;
  if (fn) {
    const inner = value.slice(value.indexOf('(') + 1, -1);
    const tokens = inner.split(/[\s,/]+/).filter(Boolean);
    const alpha = tokens[3];
    if (alpha === undefined) return 1;
    return alpha.endsWith('%') ? clamp01(parseFloat(alpha) / 100, 1) : clamp01(parseFloat(alpha), 1);
  }
  // 命名的不透明颜色（如 red）以及无法识别的写法保守地按不透明处理
  return /^[a-z]+$/.test(value) ? 1 : null;
}

/** 填充中是否含透明成分（含半透明颜色或任一渐变停靠点透明） */
export function paintHasAlpha(paint: unknown): boolean {
  if (typeof paint === 'string') {
    const alpha = parseColorAlpha(paint);
    return alpha !== null && alpha < 0.999;
  }
  if (isGradientPaint(paint)) return paint.stops.some(stop => paintHasAlpha(stop.color));
  const stops = (paint as { colorStops?: unknown })?.colorStops;
  if (Array.isArray(stops)) {
    return stops.some(stop => paintHasAlpha((stop as { color?: unknown })?.color));
  }
  return false;
}

function normalizeStops(input: unknown): GradientPaint['stops'] | null {
  if (!Array.isArray(input) || input.length === 0) return null;
  const stops = input
    .map((stop, index) => {
      const s = stop as { offset?: unknown; color?: unknown };
      return {
        offset: clamp01(Number(s.offset), input.length === 1 ? 0 : index / (input.length - 1)),
        color: typeof s.color === 'string' && s.color ? s.color : '#000000',
      };
    })
    .sort((a, b) => a.offset - b.offset);
  if (stops.length === 1) stops.push({ offset: 1, color: stops[0].color });
  return stops;
}

/**
 * 把模型渐变或旧格式的 Fabric 渐变序列化对象统一为 GradientPaint；
 * `size` 仅用于把像素单位的方向坐标换算为角度，径向渐变只取停靠点。
 */
export function normalizeGradientPaint(
  input: unknown,
  size?: { width: number; height: number }
): GradientPaint | null {
  if (!input || typeof input !== 'object') return null;
  const g = input as Record<string, unknown>;

  if (Array.isArray(g.stops)) {
    const stops = normalizeStops(g.stops);
    if (!stops) return null;
    return {
      type: g.type === 'radial' ? 'radial' : 'linear',
      angle: normalizeAngle(Number(g.angle) || 0),
      stops,
    };
  }

  if (Array.isArray(g.colorStops)) {
    const stops = normalizeStops(g.colorStops);
    if (!stops) return null;
    const coords = (g.coords ?? {}) as Record<string, unknown>;
    let dx = (Number(coords.x2) || 0) - (Number(coords.x1) || 0);
    let dy = (Number(coords.y2) || 0) - (Number(coords.y1) || 0);
    if (g.gradientUnits === 'pixels' && size && size.width > 0 && size.height > 0) {
      dx /= size.width;
      dy /= size.height;
    }
    const angle = dx === 0 && dy === 0 ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI;
    return { type: g.type === 'radial' ? 'radial' : 'linear', angle: normalizeAngle(angle), stops };
  }

  return null;
}

/** 任意输入归一化为合法 Paint：字符串原样保留，渐变对象统一格式，其余取 fallback */
export function normalizePaint(paint: unknown, fallback: Paint = '#ffffff', size?: { width: number; height: number }): Paint {
  if (typeof paint === 'string' && paint.trim()) return paint;
  const gradient = normalizeGradientPaint(paint, size);
  if (gradient) return gradient;
  if (typeof fallback === 'string') return fallback;
  return normalizeGradientPaint(fallback, size) ?? '#ffffff';
}

/** 模型渐变 -> Fabric Gradient 选项（百分比坐标，与对象尺寸无关） */
export function gradientToFabricOptions(paint: GradientPaint): Record<string, unknown> {
  const g = normalizeGradientPaint(paint) ?? {
    type: 'linear' as const,
    angle: 0,
    stops: [
      { offset: 0, color: '#ffffff' },
      { offset: 1, color: '#000000' },
    ],
  };
  const colorStops = g.stops.map(stop => ({ offset: stop.offset, color: stop.color }));
  if (g.type === 'radial') {
    return {
      type: 'radial',
      gradientUnits: 'percentage',
      coords: { x1: 0.5, y1: 0.5, r1: 0, x2: 0.5, y2: 0.5, r2: 0.5 },
      colorStops,
    };
  }
  const rad = ((g.angle ?? 0) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const half = (Math.abs(dx) + Math.abs(dy)) / 2;
  const round = (value: number) => Number(value.toFixed(4)) + 0;
  return {
    type: 'linear',
    gradientUnits: 'percentage',
    coords: { x1: round(0.5 - dx * half), y1: round(0.5 - dy * half), x2: round(0.5 + dx * half), y2: round(0.5 + dy * half) },
    colorStops,
  };
}

/** 模型 Paint -> 旧格式 JSON 中的填充值（字符串或 Fabric 渐变序列化对象） */
export function toLegacyPaint(paint: unknown, fallback: Paint = '#ffffff'): string | Record<string, unknown> {
  const normalized = normalizePaint(paint, fallback);
  return typeof normalized === 'string' ? normalized : gradientToFabricOptions(normalized);
}
