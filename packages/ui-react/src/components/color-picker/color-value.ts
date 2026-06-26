import { FastColor } from '@ant-design/fast-color';

export type ColorFormat = 'hex' | 'rgb' | 'hsb';

export type GradientStopInput = {
  color: ColorGenInput;
  percent: number;
};

export type ColorGenInput = string | GradientStopInput[] | Color | null | undefined;

export type ColorValueType = ColorGenInput;

/**
 * 兼容 antd `AggregationColor` 的轻量颜色值对象。
 */
export class Color {
  cleared: boolean;
  private metaColor: FastColor;
  private colors?: { color: Color; percent: number }[];

  constructor(color: ColorGenInput) {
    this.cleared = false;

    if (color instanceof Color) {
      this.metaColor = color.metaColor.clone();
      this.colors = color.colors?.map(info => ({
        color: new Color(info.color),
        percent: info.percent,
      }));
      this.cleared = color.cleared;
      return;
    }

    const isArray = Array.isArray(color);
    if (isArray && color.length) {
      this.colors = color.map(({ color: c, percent }) => ({
        color: new Color(c),
        percent,
      }));
      this.metaColor = new FastColor(this.colors[0]!.color.metaColor);
    } else {
      this.metaColor = new FastColor(isArray ? '' : (color ?? ''));
    }

    if (!color || (isArray && !this.colors)) {
      this.metaColor = this.metaColor.setA(0);
      this.cleared = true;
    }
  }

  toHsb() {
    const { h, s, v } = this.metaColor.toHsv();
    return { h, s, b: v, a: this.metaColor.a };
  }

  toHsbString() {
    const { h, s, b, a } = this.toHsb();
    return a < 1 ? `hsba(${h}, ${s}%, ${b}%, ${a})` : `hsb(${h}, ${s}%, ${b}%)`;
  }

  toHex() {
    return this.metaColor.toHexString().replace('#', '');
  }

  toHexString() {
    return this.metaColor.toHexString();
  }

  toRgb() {
    return this.metaColor.toRgb();
  }

  toRgbString() {
    return this.metaColor.toRgbString();
  }

  getAlpha() {
    return this.metaColor.a;
  }

  /** 纯色且 alpha 为 0，或 cleared 状态 */
  isFullyTransparent() {
    if (this.cleared) return true;
    if (this.isGradient()) return false;
    return this.getAlpha() === 0;
  }

  isGradient() {
    return !!this.colors && !this.cleared;
  }

  getColors() {
    return this.colors || [{ color: this, percent: 0 }];
  }

  toCssString() {
    const { colors } = this;
    if (colors) {
      const colorsStr = colors.map(c => `${c.color.toRgbString()} ${c.percent}%`).join(', ');
      return `linear-gradient(90deg, ${colorsStr})`;
    }
    return this.metaColor.toRgbString();
  }

  equals(other: Color | null): boolean {
    if (!other || this.isGradient() !== other.isGradient()) {
      return false;
    }
    if (!this.isGradient()) {
      return this.toHexString() === other.toHexString();
    }
    return (
      this.colors!.length === other.colors!.length &&
      this.colors!.every((c, i) => {
        const target = other.colors![i]!;
        return c.percent === target.percent && c.color.equals(target.color);
      })
    );
  }
}

export const normalizeColor = (value: ColorGenInput): Color => {
  if (value instanceof Color) return value;
  return new Color(value);
};

export const colorToPickerString = (color: Color): string => {
  if (color.cleared) return '#000000';
  if (color.isGradient()) {
    return color.getColors()[0]!.color.toRgbString();
  }
  return color.toRgbString();
};

export const gradientFromColor = (color: Color): GradientStopInput[] => {
  const base = color.cleared ? '#000000' : color.isGradient() ? color.getColors()[0]!.color.toRgbString() : color.toRgbString();
  return [
    { color: base, percent: 0 },
    { color: base, percent: 100 },
  ];
};
