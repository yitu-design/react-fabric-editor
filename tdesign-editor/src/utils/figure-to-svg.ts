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

function subTypeToPathDataFunc(t) {
  return TYPES[t] || rectData;
}

function createSvgFromPath(t, h) {
  const { width: e, height: i, fill: a, stroke: C, strokeWidth: g, dash: d } = t,
    o = (d || []).map((t) => t * g);
  let w = h(t),
    c = 1,
    p = 1;
  'string' != typeof w && ((c = w.scaleX), (p = w.scaleY), (w = w.path));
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
};
