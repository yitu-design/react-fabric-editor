export function getImageSize(url: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = () => {
      reject(new Error('图片加载失败'));
    };
    img.src = url;
    img.crossOrigin = 'anonymous';
  });
}
// export function getImageSize(e) {
//   return new Promise(h => {
//     const i = document.createElement('img');
//     ((i.onload = async () => {
//       0 === i.width || 0 === i.height ? h(await t(e)) : h({ width: i.width, height: i.height });
//     }),
//       (i.crossOrigin = 'anonymous'),
//       (i.src = e));
//   });
// }
type Size = {
  width: number;
  height: number;
};

/**
 * 计算图片适配到目标尺寸的裁剪参数（Cover 模式，居中裁剪）
 * @param targetSize 目标尺寸（画布/workarea）
 * @param imageSize 原始图片尺寸
 * @returns Fabric.js v6 裁剪参数（像素值）
 */
export function getCrop(targetSize: Size, imageSize: Size) {
  const targetRatio = targetSize.width / targetSize.height;
  const imageRatio = imageSize.width / imageSize.height;

  let cropWidth: number;
  let cropHeight: number;

  if (targetRatio >= imageRatio) {
    // 目标更宽，以图片宽度为基准，裁剪高度
    cropWidth = imageSize.width;
    cropHeight = imageSize.width / targetRatio;
  } else {
    // 目标更高，以图片高度为基准，裁剪宽度
    cropWidth = imageSize.height * targetRatio;
    cropHeight = imageSize.height;
  }

  // 居中裁剪
  const cropX = (imageSize.width - cropWidth) / 2;
  const cropY = (imageSize.height - cropHeight) / 2;

  return {
    cropX,      // 像素值
    cropY,      // 像素值
    width: cropWidth,   // 裁剪后的宽度（像素）
    height: cropHeight, // 裁剪后的高度（像素）
  };
}
