/** 深拷贝可序列化的数据 */
export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
