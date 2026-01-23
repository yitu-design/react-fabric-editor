import { FabricImage } from 'fabric';

export function loadFabricImageFromURL(src: string): Promise<FabricImage> {
  return FabricImage.fromURL(src, { crossOrigin: 'anonymous' });
}

export function loadImageFromURL(src: string): Promise<HTMLImageElement> {
  return new Promise(resolve => {
    const image = new Image();
    image.src = src;
    image.crossOrigin = 'Anonymous';
    image.onload = () => {
      resolve(image);
    };
  });
}
