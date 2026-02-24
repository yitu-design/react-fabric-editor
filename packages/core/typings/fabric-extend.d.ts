// fabric-extend.d.ts
import 'fabric';

declare module 'fabric' {
  // 扩展 FabricObject 的类型
  interface FabricObject {
    id?: string; // 新增的属性，可选
    name?: string; // 新增的属性，可选
    locked?: boolean; // 新增的属性，可选
    isCropping?: boolean;
  }

  // 扩展 ActiveSelection 的静态属性
  interface ActiveSelection {
    ownDefaults: Partial<{
      borderColor: string;
      borderDashArray: number[];
      borderScaleFactor: number;
      borderOpacityWhenMoving: number;
      cornerColor: string;
      cornerStrokeColor: string;
      cornerSize: number;
      cornerStyle: 'rect' | 'circle';
      transparentCorners: boolean;
      centeredScaling: boolean;
      centeredRotation: boolean;
    }>;
  }
}

// 不知道为什么写在这里不管用
// FabricObject.customProperties = ['name', 'id', 'locked'];
