import gradientParse from 'gradient-parser';
import { Pattern } from 'fabric';
import { colord } from 'colord';

interface IParseColorStop {
  length: {
    value: string;
  };
  type: string;
  value: string | string[];
}
// interface IGradientParse {
//   orientation: {
//     type: string;
//     value: string;
//   };
//   colorStops: IParseColorStop[];
// }

/**
 * fabric的渐变属性转换为css的渐变属性
 * @param originGradient - 需要转换的fabric渐变属性
 * @returns 转换完成后的css渐变属性
 */
export const fabricGradient2CSSGradient = (originGradient: any) => {
  // 如果是 Pattern 类型，返回默认值或空字符串
  if (originGradient instanceof Pattern || originGradient?.type === 'pattern') {
    return ''; // 或者返回一个默认的CSS值，比如 'transparent'
  }

  // 如果不是有效的渐变对象，返回空字符串
  if (!originGradient || !originGradient.type || !originGradient.colorStops) {
    return '';
  }

  let gradientFirstParam = originGradient.type === 'radial' ? 'circle' : '90deg';

  // 线性渐变需要处理角度的转换
  if (originGradient.type === 'linear') {
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    if (originGradient.coords.x1) {
      x1 = originGradient.coords.x1;
    }

    if (originGradient.coords.x2) {
      x2 = originGradient.coords.x2;
    }

    if (originGradient.coords.y1) {
      y1 = originGradient.coords.y1;
    }

    if (originGradient.coords.y2) {
      y2 = originGradient.coords.y2;
    }

    const anglePI = Math.atan2(y2 - y1, x2 - x1);
    const half = 180;
    const coefficient = 90;
    const angle = Math.round(anglePI * (half / Math.PI)) + coefficient;
    gradientFirstParam = `${angle}deg`;
  }

  // 将colorStops转换
  const colorStopsArr: string[] = [];
  originGradient.colorStops.forEach((item: any) => {
    const percent = 100;
    const { r, g, b, a }: { r: number; g: number; b: number; a: number } = colord(item.color).toRgb();
    const color = `rgba(${r}, ${g}, ${b}, ${a})`;
    const offset = (Number(item.offset) * percent).toFixed();
    colorStopsArr.push(`${color} ${offset}%`);
  });

  return `${originGradient.type}-gradient(${gradientFirstParam}, ${colorStopsArr.toString()})`;
};

/**
 * 将css的渐变属性转换为fabric的渐变
 * @param originColor - css渐变属性
 * @example
 * linear-gradient 目前支持角度、left、top、right、bottom的方向填写
 * radial-gradient 目前只支持colorStops的配置，其他的例如椭圆等配置不支持
 * colorStops目前支持 literal, hex, rgb, rgba
 * 举例：
 * linear-gradient(90deg,  rgba(26,104,220,1) 0%, rgba(220,26,166,1) 37%, RGBA(130, 127, 41, 1) 69%, rgba(1,1,1,1) 100%)
 * radial-gradient(circle, #333 0%, #333 50%, #eee 75%, #333 75%)
 * @returns 转换后的渐变属性
 */
export const cssGradient2FabricGradient = (originColor: string): any => {
  const parseGradient = gradientParse.parse(originColor);
  if (parseGradient.length > 0 && parseGradient[0].type === 'linear-gradient') {
    return linearGradient2Fabric(parseGradient[0]);
  }

  if (parseGradient.length > 0 && parseGradient[0].type === 'radial-gradient') {
    return radialGradient2Fabric(parseGradient[0]);
  }
  return null;
};

/**
 * 将解析后的colorStops转换为fabric的colorStops
 * @param colorStops 解析后的colorStops
 * @returns
 */
const resetColorStops = (colorStops: IParseColorStop[]) => {
  const colorStopsArr: any[] = [];
  colorStops.forEach((item, index) => {
    const percent = 100;
    const offset = item.length ? Number(item.length.value) / percent : index / colorStops.length;
    if (item.type === 'hex') {
      colorStopsArr.push({ offset, color: `#${item.value}` });
    } else if (item.type === 'rgba') {
      colorStopsArr.push({ offset, color: `rgba(${item.value.toString()})` });
    } else if (item.type === 'rgb') {
      colorStopsArr.push({ offset, color: `rgb(${item.value.toString()})` });
    } else if (item.type === 'literal') {
      colorStopsArr.push({ offset, color: `${item.value}` });
    }
  });

  return colorStopsArr;
};

/**
 * 将css的线性渐变转换为fabric的渐变
 * @param linearGradient 解析出来的线性渐变
 * @returns
 */
const linearGradient2Fabric = (linearGradient: any) => {
  // 获取渐变角度
  let angle = '90';
  if (linearGradient.orientation?.type === 'angular') {
    angle = linearGradient.orientation.value;
  }

  if (linearGradient.orientation?.type === 'directional') {
    const angleChange = {
      top: '0',
      bottom: '180',
      left: '270',
      right: '90',
    };
    angle = angleChange[linearGradient.orientation.value as keyof typeof angleChange];
  }

  const coefficient = 50;
  const percent = 100;
  const half = 180;
  const anglePI = -parseInt(angle, 10) * (Math.PI / half);
  const angleCoords = {
    x1: Math.round(coefficient + Math.sin(anglePI) * coefficient) / percent,
    y1: Math.round(coefficient + Math.cos(anglePI) * coefficient) / percent,
    x2: Math.round(coefficient + Math.sin(anglePI + Math.PI) * coefficient) / percent,
    y2: Math.round(coefficient + Math.cos(anglePI + Math.PI) * coefficient) / percent,
  };

  return {
    type: 'linear',
    gradientUnits: 'percentage',
    coords: {
      x1: angleCoords.x1 || 0,
      y1: angleCoords.y1 || 0,
      x2: angleCoords.x2 || 0,
      y2: angleCoords.y2 || 0,
    },
    colorStops: resetColorStops(linearGradient.colorStops),
  };
};

/**
 * 将css的径向渐变转换为fabric的渐变
 * @param radialGradient 解析出来的径向渐变
 * @returns
 */
const radialGradient2Fabric = (radialGradient: any) => {};
