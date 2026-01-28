/**
 * 将 fill 值转换为 ColorPicker 可识别的格式
 */
export const convertFillToPickerValue = (fill: any) => {
  if (!fill) return undefined;

  // 纯色字符串
  if (typeof fill === 'string') {
    return fill;
  }

  // fabric Gradient 对象 -> ColorPicker 渐变数组格式
  if (typeof fill === 'object' && 'colorStops' in fill && Array.isArray(fill.colorStops)) {
    return fill.colorStops.map((stop: { color: string; offset: number }) => ({
      color: stop.color,
      percent: stop.offset * 100,
    }));
  }

  return undefined;
};

/**
 * TODO：临时方法添加元素
 * 生成随机颜色
 * @returns 十六进制颜色值，如 '#FF5733'
 */
export const getRandomColor = () => {
  const letters = '0123456789ABCDEF';
  let color = '#';
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
};
