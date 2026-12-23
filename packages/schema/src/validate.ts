import type { ZodError } from 'zod';
import { DesignValidationError, formatZodPath, type DesignIssue } from './errors.js';
import { designSchemaCanonical, designSchemaLenient } from './schemas.js';
import type { DesignDocument } from './types.js';

export type DesignValidationMode = 'lenient' | 'canonical';

export interface ValidateDesignOptions {
  /** 默认 `canonical`。编辑器加载请用 `lenient` */
  mode?: DesignValidationMode;
}

export interface ValidateDesignSuccess {
  success: true;
  data: DesignDocument;
  issues: [];
}

export interface ValidateDesignFailure {
  success: false;
  data?: undefined;
  issues: DesignIssue[];
}

export type ValidateDesignResult = ValidateDesignSuccess | ValidateDesignFailure;

function schemaFor(mode: DesignValidationMode) {
  return mode === 'lenient' ? designSchemaLenient : designSchemaCanonical;
}

function issuesFromZod(error: ZodError): DesignIssue[] {
  return error.issues.map(issue => ({
    path: formatZodPath(issue.path),
    message: issue.message,
  }));
}

function parseInput(input: unknown): unknown {
  if (typeof input === 'string') return JSON.parse(input) as unknown;
  return input;
}

/** 校验设计稿。默认走完整模式，缺必填字段时返回路径。 */
export function validateDesign(input: unknown, options?: ValidateDesignOptions): ValidateDesignResult {
  const mode = options?.mode ?? 'canonical';
  let parsed: unknown;
  try {
    parsed = parseInput(input);
  } catch (cause) {
    return {
      success: false,
      issues: [{ path: '', message: cause instanceof Error ? cause.message : 'Invalid JSON' }],
    };
  }

  const result = schemaFor(mode).safeParse(parsed);
  if (!result.success) {
    return { success: false, issues: issuesFromZod(result.error) };
  }
  return { success: true, data: result.data as DesignDocument, issues: [] };
}

/** 校验并返回文档。失败时抛出 `DesignValidationError`。 */
export function parseDesign(input: unknown, options?: ValidateDesignOptions): DesignDocument {
  const result = validateDesign(input, options);
  if (!result.success) throw new DesignValidationError(result.issues);
  return result.data;
}
