interface RectParams {
  width: number;
  height: number;
  cornerRadius: number;
}

interface FigureParams extends RectParams {
  id?: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  dash?: number[];
  subType: string;
}

type PathResult = string | { path: string; scaleX: number; scaleY: number };
type PathDataFunc = (params: FigureParams) => PathResult;

export const rectData = ({ width, height, cornerRadius }: RectParams): string => {
  if (cornerRadius > 0) {
    const r = Math.min(cornerRadius, width / 2, height / 2);
    return `M 0 ${r} A ${r} ${r} 0 0 1 ${r} 0 L ${width - r} 0 A ${r} ${r} 0 0 1 ${width} ${r} L ${width} ${
      height - r
    } A ${r} ${r} 0 0 1 ${width - r} ${height} L ${r} ${height} A ${r} ${r} 0 0 1 0 ${height - r} Z`;
  }
  return `M 0 0 L ${width} 0 L ${width} ${height} L 0 ${height} Z`;
};

export const TYPES: Record<string, PathDataFunc> = {
  rect: rectData,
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
