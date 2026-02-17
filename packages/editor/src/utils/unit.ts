type Unit = 'px' | 'pt' | 'mm' | 'cm' | 'in';

interface PxToUnitParams {
  px: number;
  unit?: Unit;
  dpi: number;
}

interface PxToUnitRoundedParams {
  px: number;
  unit?: Unit;
  precious?: number;
  dpi?: number;
}

interface UnitToPxParams {
  unitVal: number;
  dpi: number;
  unit: Unit;
}

interface UnitStringParams extends PxToUnitParams {}

export function pxToUnit({ px, unit = 'px', dpi }: PxToUnitParams): number {
  switch (unit) {
    case 'pt':
    default:
      return px;
    case 'mm':
      return px / (dpi / 25.4);
    case 'cm':
      return px / (dpi / 2.54);
    case 'in':
      return px / dpi;
  }
}

export function pxToUnitRounded({ px, precious = 2, dpi = 72, unit = 'px' }: PxToUnitRoundedParams): number {
  return parseFloat(pxToUnit({ px, dpi, unit }).toFixed(precious));
}

export function unitToPx({ unitVal, dpi, unit }: UnitToPxParams): number {
  return unitVal / pxToUnit({ px: 1, unit, dpi });
}

export function pxToUnitString(params: UnitStringParams): string {
  const value = parseFloat(pxToUnit(params).toFixed(1));
  const { unit = 'px' } = params;

  switch (unit) {
    case 'pt':
      return `${Math.round(value)}pt`;
    case 'mm':
      return `${value}mm`;
    case 'cm':
      return `${value}cm`;
    case 'in':
      return `${value}in`;
    default:
      return `${Math.round(value)}px`;
  }
}
