// 基础尺寸类型（通用）
interface SizeParams {
  width: number;
  height: number;
}

// 矩形参数（带圆角）
interface RectParams extends SizeParams {
  cornerRadius?: number;
}

// 图形完整参数
interface FigureParams extends SizeParams {
  id?: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  dash?: number[];
  subType: string;
  cornerRadius?: number; // 仅 rect 使用
}

type PathResult = string | { path: string; scaleX: number; scaleY: number };
type PathDataFunc = (params: FigureParams) => PathResult;

export const rectData = ({ width, height, cornerRadius = 0 }: RectParams): string => {
  if (cornerRadius > 0) {
    const r = Math.min(cornerRadius, width / 2, height / 2);
    return `M 0 ${r} A ${r} ${r} 0 0 1 ${r} 0 L ${width - r} 0 A ${r} ${r} 0 0 1 ${width} ${r} L ${width} ${
      height - r
    } A ${r} ${r} 0 0 1 ${width - r} ${height} L ${r} ${height} A ${r} ${r} 0 0 1 0 ${height - r} Z`;
  }
  return `M 0 0 L ${width} 0 L ${width} ${height} L 0 ${height} Z`;
};
export const circleData = ({ width, height }: SizeParams): string => {
  const rx = width / 2;
  const ry = height / 2;
  return `M ${rx} ${ry} m -${rx}, 0 a ${rx},${ry} 0 1,0 ${width},0 a ${rx},${ry} 0 1,0 -${width},0`;
};
export function starPath({ width: t, height: h }: SizeParams) {
  const i = t / 2,
    C = h / 2,
    e = t / 2,
    a = h / 2,
    g = e / 2,
    d = a / 2;
  let w = '',
    o = Math.PI / 5;
  for (let p = 0; p < 10; p++) {
    const t = p % 2 == 0 ? a : d,
      h = i + (p % 2 == 0 ? e : g) * Math.sin(p * o),
      L = C - t * Math.cos(p * o);
    0 === p ? (w = `M ${h} ${L}`) : (w += ` L ${h} ${L}`);
  }
  return w + ' Z';
}
export const triangleData = ({ width: t, height: h }: SizeParams) => `M ${t / 2} 0 L ${t} ${h} L 0 ${h} Z`;
export const rightTriangleData = ({ width: t, height: h }: SizeParams) => `M 0 0 L ${t} 0 L 0 ${h} Z`;
export function diamondPath({ width: t, height: h }: SizeParams) {
  const i = t / 2,
    C = h / 2;
  return `M ${i} 0 L ${t} ${C} L ${i} ${h} L 0 ${C} Z`;
}
export function pentagonPath({ width: t, height: h }: SizeParams) {
  const i = t / 2,
    C = h / 2,
    e = t / 2,
    a = h / 2;
  let g = '',
    d = (2 * Math.PI) / 5;
  for (let w = 0; w < 5; w++) {
    const t = a,
      h = i + e * Math.sin(w * d),
      o = C - t * Math.cos(w * d);
    0 === w ? (g = `M ${h} ${o}`) : (g += ` L ${h} ${o}`);
  }
  return g + ' Z';
}
export function hexagonPath({ width: t, height: h }: SizeParams) {
  const i = t / 2,
    C = h / 2,
    e = t / 2,
    a = h / 2;
  let g = '',
    d = (2 * Math.PI) / 6;
  for (let w = 0; w < 6; w++) {
    const t = a,
      h = i + e * Math.sin(w * d),
      o = C - t * Math.cos(w * d);
    0 === w ? (g = `M ${h} ${o}`) : (g += ` L ${h} ${o}`);
  }
  return g + ' Z';
}
export function speechBubblePath({ width: t, height: h }: SizeParams) {
  const i = 0.1 * Math.min(t, h),
    C = 0.2 * t,
    e = 0.2 * h,
    a = 0.5 * t;
  let g = `M ${i},0`;
  return (
    (g += ' H ' + (t - i)),
    (g += ` A ${i},${i} 0 0 1 ${t},${i}`),
    (g += ' V ' + (h - i - e)),
    (g += ` A ${i},${i} 0 0 1 ${t - i},${h - e}`),
    (g += ` H ${a + C / 2}`),
    (g += ` L ${a},${h}`),
    (g += ` L ${a - C / 2},${h - e}`),
    (g += ` H ${i}`),
    (g += ` A ${i},${i} 0 0 1 0,${h - i - e}`),
    (g += ` V ${i}`),
    (g += ` A ${i},${i} 0 0 1 ${i},0`),
    (g += ' Z'),
    g
  );
}
export function crossPath({ width: t, height: h }: SizeParams) {
  const i = 0.3 * t,
    C = 0.3 * h,
    e = t / 2,
    a = h / 2,
    g = e - i / 2,
    d = e + i / 2,
    w = a - C / 2,
    o = a + C / 2;
  let p = `M ${g},0 `;
  return (
    (p += `H ${d} `),
    (p += `V ${w} `),
    (p += `H ${t} `),
    (p += `V ${o} `),
    (p += `H ${d} `),
    (p += `V ${h} `),
    (p += `H ${g} `),
    (p += `V ${o} `),
    (p += 'H 0 '),
    (p += `V ${w} `),
    (p += `H ${g} `),
    (p += 'V 0 '),
    (p += 'Z'),
    p
  );
}

export const TYPES: Record<string, PathDataFunc> = {
  rect: rectData,
  circle: circleData,
  star: starPath,
  triangle: triangleData,
  rightTriangle: rightTriangleData,
  diamond: diamondPath,
  pentagon: pentagonPath,
  hexagon: hexagonPath,
  speechBubble: speechBubblePath,
  cross: crossPath,
};

function subTypeToPathDataFunc(subType: string): PathDataFunc {
  return TYPES[subType] || rectData;
}

function createSvgFromPath(params: FigureParams, pathFunc: PathDataFunc): string {
  const { width, height, fill, stroke, strokeWidth, dash } = params;
  const dashArray = (dash || []).map(d => d * strokeWidth);

  let pathData = pathFunc(params);
  let scaleX = 1;
  let scaleY = 1;

  if (typeof pathData !== 'string') {
    scaleX = pathData.scaleX;
    scaleY = pathData.scaleY;
    pathData = pathData.path;
  }

  const clipId = `clip-${params.id || Math.random()}`;

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
    <clipPath id="${clipId}">
      <path d="${pathData}" />
    </clipPath>
  </defs>

  <!-- Path for the fill -->
  <path d="${pathData}" fill="${fill}" transform="scale(${scaleX}, ${scaleY})"/>

  <!-- Path for the stroke, clipped by the star path -->
  <path d="${pathData}" fill="none" stroke="${stroke}" stroke-width="${
    2 * strokeWidth
  }" clip-path="url(#${clipId})" transform="scale(${scaleX}, ${scaleY})" stroke-dasharray="${dashArray.join(' ')}"/>
    </svg>
  `;
}

export function figureToSvg(params: FigureParams): string {
  const { subType } = params;
  const pathFunc = subTypeToPathDataFunc(subType);

  if (pathFunc) {
    return createSvgFromPath(params, pathFunc);
  }

  console.error(`error: Can not convert ${subType} figure to svg.`);
  return rectData(params);
}
