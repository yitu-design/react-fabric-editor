import { z } from 'zod';
import { designSchemaCanonical } from './schemas.js';

/** 由完整校验 schema 生成的 JSON Schema，供 AI 与外部工具使用 */
export const designJsonSchema = z.toJSONSchema(designSchemaCanonical, {
  io: 'input',
  cycles: 'ref',
  reused: 'ref',
  unrepresentable: 'any',
});
