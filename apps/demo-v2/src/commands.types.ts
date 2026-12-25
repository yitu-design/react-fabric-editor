// 公开命令类型的编译检查，由 tsc 执行，不在运行时加载
import type { HeadlessEditor } from '@ydesign/core';
import type { StoreType } from '@ydesign/react-editor/model/store';

declare module '@ydesign/core' {
  interface EditorCommands {
    demoCustom(id: string): number;
  }
}

export function check({ commands }: HeadlessEditor) {
  const custom: number = commands.demoCustom('a');
  const ids: string[] = commands.duplicateSelection();
  // @ts-expect-error 命令名写错
  commands.setSelectionStlye({ fill: '#000' });
  // @ts-expect-error 参数类型不对
  commands.setZoom('1');
  return { custom, ids };
}

/** 包的声明若引用了未声明的依赖，类型会退化为 any，这里的错误断言随之失效 */
export function checkStore(store: StoreType) {
  // @ts-expect-error 文档不是数字
  const document: number = store.toJSON();
  // @ts-expect-error 页面不是数字
  const page: number = store.activePage;
  return { document, page };
}
