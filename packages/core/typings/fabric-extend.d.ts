// fabric-extend.d.ts
import 'fabric';

declare module 'fabric' {
  // 扩展 FabricObject 的类型
  interface FabricObject {
    id?: string; // 新增的属性，可选
    name?: string; // 新增的属性，可选
    locked?: boolean; // 新增的属性，可选
  }
}
