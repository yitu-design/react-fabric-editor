export { SCHEMA_VERSION, designSchemaCanonical, designSchemaLenient } from './schemas.js';
export { designJsonSchema } from './json-schema.js';
export { validateDesign, parseDesign, type DesignValidationMode, type ValidateDesignOptions, type ValidateDesignResult } from './validate.js';
export { normalizeDesign } from './normalize.js';
export { DesignValidationError, type DesignIssue } from './errors.js';
export type {
  JsonPrimitive,
  JsonValue,
  GradientStop,
  GradientPaint,
  Paint,
  ShadowStyle,
  StrokeCap,
  StrokeJoin,
  StrokeAlign,
  ShapeGeometry,
  LineMarker,
  TextCharStyle,
  TextStyleRange,
  ImageCrop,
  ImageFilter,
  FontResource,
  BaseElement,
  RectElement,
  ShapeElement,
  LineElement,
  TextElement,
  ImageElement,
  GroupElement,
  UnknownElement,
  DesignElement,
  DesignPage,
  DesignDocument,
  EditorDocument,
} from './types.js';
