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
export function getCrop(elementSize: Size, originalImageSize: Size) {
  console.log(elementSize);
  console.log(originalImageSize);
  const { width, height } = elementSize;
  const o = width / height;
  let n, r;
  o >= originalImageSize.width / originalImageSize.height
    ? ((n = originalImageSize.width), (r = originalImageSize.width / o))
    : ((n = originalImageSize.height * o), (r = originalImageSize.height));
  const g = (originalImageSize.width - n) / 2,
    c = (originalImageSize.height - r) / 2;
  return {
    cropX: g / originalImageSize.width,
    cropY: c / originalImageSize.height,
    cropWidth: n / originalImageSize.width,
    cropHeight: r / originalImageSize.height,
  };
}
