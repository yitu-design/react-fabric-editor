export const rectData = ({ width: t, height: h, cornerRadius: e }) => {
  if (e > 0) {
    const i = Math.min(e, t / 2, h / 2);
    return `M 0 ${i} A ${i} ${i} 0 0 1 ${i} 0 L ${t - i} 0 A ${i} ${i} 0 0 1 ${t} ${i} L ${t} ${
      h - i
    } A ${i} ${i} 0 0 1 ${t - i} ${h} L ${i} ${h} A ${i} ${i} 0 0 1 0 ${h - i} Z`;
  }
  return `M 0 0 L ${t} 0 L ${t} ${h} L 0 ${h} Z`;
};

export const triangleData = ({ width: t, height: h }) => `M ${t / 2} 0 L ${t} ${h} L 0 ${h} Z`;

export const rightTriangleData = ({ width: t, height: h }) => `M 0 0 L ${t} 0 L 0 ${h} Z`;

export const circleData = ({ width: t, height: h }) =>
  `M ${t / 2} ${h / 2} m -${t / 2}, 0 a ${t / 2},${h / 2} 0 1,0 ${t},0 a ${t / 2},${h / 2} 0 1,0 -${t},0`;

function starPath({ width: t, height: h }) {
  const e = t / 2,
    i = h / 2,
    a = t / 2,
    C = h / 2,
    g = a / 2,
    d = C / 2;
  let o = '',
    w = Math.PI / 5;
  for (let t = 0; t < 10; t++) {
    const h = t % 2 == 0 ? C : d,
      c = e + (t % 2 == 0 ? a : g) * Math.sin(t * w),
      p = i - h * Math.cos(t * w);
    0 === t ? (o = `M ${c} ${p}`) : (o += ` L ${c} ${p}`);
  }
  return o + ' Z';
}
function diamondPath({ width: t, height: h }) {
  const e = t / 2,
    i = h / 2;
  return `M ${e} 0 L ${t} ${i} L ${e} ${h} L 0 ${i} Z`;
}
function pentagonPath({ width: t, height: h }) {
  const e = t / 2,
    i = h / 2,
    a = t / 2,
    C = h / 2;
  let g = '',
    d = (2 * Math.PI) / 5;
  for (let t = 0; t < 5; t++) {
    const h = C,
      o = e + a * Math.sin(t * d),
      w = i - h * Math.cos(t * d);
    0 === t ? (g = `M ${o} ${w}`) : (g += ` L ${o} ${w}`);
  }
  return g + ' Z';
}
function hexagonPath({ width: t, height: h }) {
  const e = t / 2,
    i = h / 2,
    a = t / 2,
    C = h / 2;
  let g = '',
    d = (2 * Math.PI) / 6;
  for (let t = 0; t < 6; t++) {
    const h = C,
      o = e + a * Math.sin(t * d),
      w = i - h * Math.cos(t * d);
    0 === t ? (g = `M ${o} ${w}`) : (g += ` L ${o} ${w}`);
  }
  return g + ' Z';
}
function getScaledPath({ path: t, aspectRatio: h, width: e, height: i }) {
  return { path: t, scaleX: e / h.width, scaleY: i / h.height };
}
function speechBubblePath({ width: t, height: h }) {
  const e = 0.1 * Math.min(t, h),
    i = 0.2 * t,
    a = 0.2 * h,
    C = 0.5 * t;
  let g = `M ${e},0`;
  return (
    (g += ' H ' + (t - e)),
    (g += ` A ${e},${e} 0 0 1 ${t},${e}`),
    (g += ' V ' + (h - e - a)),
    (g += ` A ${e},${e} 0 0 1 ${t - e},${h - a}`),
    (g += ` H ${C + i / 2}`),
    (g += ` L ${C},${h}`),
    (g += ` L ${C - i / 2},${h - a}`),
    (g += ` H ${e}`),
    (g += ` A ${e},${e} 0 0 1 0,${h - e - a}`),
    (g += ` V ${e}`),
    (g += ` A ${e},${e} 0 0 1 ${e},0`),
    (g += ' Z'),
    g
  );
}
function crossPath({ width: t, height: h }) {
  const e = 0.3 * t,
    i = 0.3 * h,
    a = t / 2,
    C = h / 2,
    g = a - e / 2,
    d = a + e / 2,
    o = C - i / 2,
    w = C + i / 2;
  let c = `M ${g},0 `;
  return (
    (c += `H ${d} `),
    (c += `V ${o} `),
    (c += `H ${t} `),
    (c += `V ${w} `),
    (c += `H ${d} `),
    (c += `V ${h} `),
    (c += `H ${g} `),
    (c += `V ${w} `),
    (c += 'H 0 '),
    (c += `V ${o} `),
    (c += `H ${g} `),
    (c += 'V 0 '),
    (c += 'Z'),
    c
  );
}

function subTypeToPathDataFunc(t) {
  return TYPES[t] || rectData;
}

function createSvgFromPath(t, h) {
  const { width: e, height: i, fill: a, stroke: C, strokeWidth: g, dash: d } = t,
    o = (d || []).map((t) => t * g);
  let w = h(t),
    c = 1,
    p = 1;
  'string' !== typeof w && ((c = w.scaleX), (p = w.scaleY), (w = w.path));
  const s = `clip-${t.id || Math.random()}`;
  return `\n    <svg xmlns="http://www.w3.org/2000/svg" width="${e}" height="${i}">\n    <defs>\n    <clipPath id="${s}">\n      <path d="${w}" />\n    </clipPath>\n  </defs>\n\n  \x3c!-- Path for the fill --\x3e\n  <path d="${w}" fill="${a}" transform="scale(${c}, ${p})"/>\n\n  \x3c!-- Path for the stroke, clipped by the star path --\x3e\n  <path d="${w}" fill="none" stroke="${C}" stroke-width="${
    2 * g
  }" clip-path="url(#${s})" transform="scale(${c}, ${p})" stroke-dasharray="${o.join(' ')}"/>\n    </svg>\n  `;
}

export function figureToSvg(t) {
  const { subType: h } = t,
    e = subTypeToPathDataFunc(h);
  return e
    ? createSvgFromPath(t, e)
    : (console.error(`Polotno error: Can not convert ${t.subType} figure to svg.`), (0, exports.rectData)(t));
}

export const TYPES = {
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
  // arc: ({ width: t, height: h }) =>
  //   getScaledPath({
  //     path: 'M234 117C234 85.97 221.673 56.21 199.731 34.269C177.79 12.327 148.03 0 117 0C85.97 0 56.2103 12.327 34.2685 34.268C12.3268 56.21 0 85.97 0 117H117H234Z',
  //     aspectRatio: { width: 234, height: 117 },
  //     width: t,
  //     height: h,
  //   }),
  // cloud: ({ width: t, height: h }) =>
  //   getScaledPath({
  //     path: 'M216.41 57.006C216.961 54.084 217.249 51.069 217.249 47.986C217.249 21.4841 195.972 0 169.725 0C153.666 0 139.467 8.043 130.865 20.3575C122.606 13.3566 111.954 9.1402 100.327 9.1402C74.3322 9.1402 53.2123 30.2136 52.8094 56.364H52.8035C23.6407 56.364 0 80.235 0 109.682C0 139.129 23.6407 163 52.8035 163H208.197C237.359 163 261 139.129 261 109.682C261 83.056 241.672 60.99 216.41 57.006Z',
  //     aspectRatio: { width: 261, height: 163 },
  //     width: t,
  //     height: h,
  //   }),
  rightArrow: ({ width: t, height: h }) => {
    const e = 0.6 * t;
    return `M 0 ${h / 4} L ${e} ${h / 4} L ${e} 0 L ${t} ${h / 2} L ${e} ${h} L ${e} ${0.75 * h} L 0 ${0.75 * h} Z`;
  },
  leftArrow: ({ width: t, height: h }) => {
    const e = 0.4 * t;
    return `M ${t} ${h / 4} L ${e} ${h / 4} L ${e} 0 L 0 ${h / 2} L ${e} ${h} L ${e} ${0.75 * h} L ${t} ${0.75 * h} Z`;
  },
  downArrow: ({ width: t, height: h }) => {
    const e = 0.6 * h;
    return `M ${t / 4} 0 L ${t / 4} ${e} L 0 ${e} L ${t / 2} ${h} L ${t} ${e} L ${0.75 * t} ${e} L ${0.75 * t} 0 Z`;
  },
  upArrow: ({ width: t, height: h }) => {
    const e = 0.4 * h;
    return `M ${t / 4} ${h} L ${t / 4} ${e} L 0 ${e} L ${t / 2} 0 L ${t} ${e} L ${0.75 * t} ${e} L ${0.75 * t} ${h} Z`;
  },
  // asterisk1: ({ width: t, height: h }) =>
  //   getScaledPath({
  //     path: 'M45.5265 218.498C51.5466 222.87 58.5359 224.98 65.4742 224.98C75.916 224.98 86.221 220.2 92.853 211.217C92.872 211.198 92.89 211.178 92.907 211.157C92.923 211.136 92.939 211.115 92.954 211.094L92.977 211.061C92.993 211.039 93.008 211.017 93.023 210.996L116.491 178.725L139.959 210.996C139.982 211.031 140.006 211.058 140.029 211.088C140.04 211.102 140.05 211.116 140.061 211.132C151.115 226.188 172.355 229.505 187.473 218.515C202.608 207.526 205.992 186.278 195.074 171.104L195.05 171.066C195.03 171.034 195.014 171.01 194.989 170.985L171.572 138.696L209.512 126.346C227.334 120.545 237.129 101.305 231.33 83.476C225.532 65.648 206.315 55.8493 188.476 61.6334L150.537 73.933L150.52 34.0064C150.502 15.2594 135.248 0 116.508 0C97.768 0 82.514 15.2594 82.497 34.0234L82.463 73.916L44.5233 61.6163C44.5083 61.6163 44.49 61.613 44.4716 61.6078C44.4477 61.6014 44.4232 61.5918 44.4041 61.5823C26.5992 55.8664 7.45076 65.665 1.66886 83.46C-4.11314 101.254 5.61427 120.426 23.3511 126.278C23.3675 126.283 23.3822 126.289 23.3963 126.295L23.4588 126.319L23.4873 126.329L61.4098 138.679L37.9929 170.968C37.9844 170.985 37.9718 171.002 37.9591 171.019C37.9462 171.036 37.9336 171.053 37.9251 171.07C26.9903 186.244 30.3915 207.509 45.5265 218.498Z',
  //     aspectRatio: { width: 233, height: 225 },
  //     width: t,
  //     height: h,
  //   }),
};
