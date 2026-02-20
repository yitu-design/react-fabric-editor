export type UnitType = 'pt' | 'mm' | 'cm' | 'in' | 'px';
type fromPx = {
  px: number;
  unit: UnitType;
  dpi: number;
};
export function pxToUnit({ px, unit = 'px', dpi }: fromPx) {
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

export function pxToUnitRounded({
  px,
  precious = 2,
  dpi = 72,
  unit = 'px',
}: fromPx & {
  precious?: number;
}) {
  return parseFloat(pxToUnit({ px, dpi, unit }).toFixed(precious));
}

export function unitToPx({ unitVal, dpi, unit }: { unitVal: any; dpi: any; unit: any }) {
  return unitVal / pxToUnit({ px: 1, unit, dpi });
}

export function pxToUnitString(params: fromPx): string {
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
