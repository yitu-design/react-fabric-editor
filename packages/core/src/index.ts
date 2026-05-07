export * from './constants';
export * from './interface';
export * from './editor';
export * from './state';
export * from './utils/parser';
export type { HotkeyBinding } from './handlers/HotkeyHandler';
export type { ImageStrokeOptions } from './handlers/ImageStrokeHandler';
export type { InpaintMode } from './handlers/InpaintHandler';
export type { RulerHandlerOptions } from './handlers/RulerHandler';
export { nanoid } from 'nanoid';

//TODO：测试代码，测试能导出最大尺寸是多少
// async function canExportCanvas(size: number, type = 'image/png') {
//   return new Promise(resolve => {
//     try {
//       const canvas = document.createElement('canvas');
//       canvas.width = size;
//       canvas.height = size;
//       const ctx = canvas.getContext('2d');

//       if (!ctx) return resolve(false);

//       ctx.fillStyle = '#f00';
//       ctx.fillRect(0, 0, size, size);

//       canvas.toBlob(blob => {
//         resolve(!!blob && blob.size > 0);
//       }, type);
//     } catch (e) {
//       resolve(false);
//     }
//   });
// }

// async function detectMaxExportSize() {
//   let low = 1;
//   let high = 20000;
//   let ans = 0;

//   while (low <= high) {
//     const mid = Math.floor((low + high) / 2);
//     const ok = await canExportCanvas(mid);

//     if (ok) {
//       ans = mid;
//       low = mid + 1;
//     } else {
//       high = mid - 1;
//     }
//   }

//   console.log('最大可导出正方形尺寸约为:', ans, 'x', ans);
//   return ans;
// }

// detectMaxExportSize();
