import { FastColor } from '@ant-design/fast-color';

export type ColorFormat = 'hex' | 'rgb' | 'hsb';

export type GradientStopInput = {
  color: ColorGenInput;
  percent: number;
};

export type ColorGenInput = string | GradientStopInput[] | Color | null | undefined;
export type ColorValueType = ColorGenInput;

/**
 * Stable color value passed through the editor's ColorPicker callbacks.
 * It intentionally keeps the API used by the previous picker so Fabric
 * serialization remains backwards compatible.
 */
export class Color {
  cleared: boolean;
  private metaColor: FastColor;
  private colors?: { color: Color; percent: number }[];

  constructor(color: ColorGenInput) {
    this.cleared = false;

    if (color instanceof Color) {
      this.metaColor = color.metaColor.clone();
      this.colors = color.colors?.map(stop => ({
        color: new Color(stop.color),
        percent: stop.percent,
      }));
      this.cleared = color.cleared;
      return;
    }

    const isGradient = Array.isArray(color);
    if (isGradient && color.length > 0) {
      this.colors = color.map(stop => ({
        color: new Color(stop.color),
        percent: stop.percent,
      }));
      this.metaColor = new FastColor(this.colors[0]!.color.metaColor);
    } else {
      this.metaColor = new FastColor(isGradient ? '' : (color ?? ''));
    }

    if (!color || (isGradient && !this.colors)) {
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
    if (this.colors) {
      const colors = this.colors.map(stop => `${stop.color.toRgbString()} ${stop.percent}%`).join(', ');
      return `linear-gradient(90deg, ${colors})`;
    }
    return this.metaColor.toRgbString();
  }

  equals(other: Color | null): boolean {
    if (!other || this.isGradient() !== other.isGradient()) return false;
    if (!this.isGradient()) {
      return this.toRgbString() === other.toRgbString();
    }
    return (
      this.colors!.length === other.colors!.length &&
      this.colors!.every((stop, index) => {
        const target = other.colors![index]!;
        return stop.percent === target.percent && stop.color.equals(target.color);
      })
    );
  }
}

export const normalizeColor = (value: ColorGenInput) => (value instanceof Color ? value : new Color(value));

export const colorToPickerString = (color: Color) => {
  if (color.cleared) return 'rgba(0, 0, 0, 0)';
  if (color.isGradient()) return color.getColors()[0]!.color.toRgbString();
  return color.toRgbString();
};

export const gradientFromColor = (color: Color): GradientStopInput[] => {
  const base = color.cleared ? 'rgba(0, 0, 0, 0)' : color.isGradient() ? color.getColors()[0]!.color.toRgbString() : color.toRgbString();
  return [
    { color: base, percent: 0 },
    { color: base, percent: 100 },
  ];
};
