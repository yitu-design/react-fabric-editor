import { nanoid } from 'nanoid';

/** 生成画布元素 id，与编辑器内部规则一致（6 位） */
export function generateObjectId(): string {
  return nanoid(6);
}
