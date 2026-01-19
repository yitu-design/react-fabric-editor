import { FabricObject, StaticCanvas } from 'fabric';

import Base from './Base';
import { PROPERTIES_TO_INCLUDE } from '../constants';

FabricObject.customProperties = PROPERTIES_TO_INCLUDE;

export interface ExportOptions {
  multiplier: number;
  format?: 'jpeg' | 'png' | 'webp';
  quality?: number;
  enableRetinaScaling?: boolean;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  filter?: (object: any) => boolean;
}

// 渲染处理器
class RendererHandler extends Base {
  // public async render(template: any) {
  //   return await this.toDataURL(template);
  // }

  // 导出base64
  public async toDataURL(options?: ExportOptions): Promise<string | null> {
    return new Promise(async (resolve, reject) => {
      const workarea = this.editor.workareaHandler.getWorkarea();
      const staticCanvas = new StaticCanvas(undefined);
      // this.setDimensions(staticCanvas, frame);
      staticCanvas.setDimensions({
        width: workarea?.width,
        height: workarea?.height,
      });
      // await this.loadTemplate(staticCanvas, template, params);
      const json = this.canvas.toJSON();
      console.log('json ---> toDataURL', json);
      await staticCanvas.loadFromJSON(json);
      const data = staticCanvas.toDataURL(options);
      // return data
      resolve(data);
      console.log('导出完毕，执行销毁 staticCanvas toDataURL');
      staticCanvas.dispose();
    });
  }

  // 导出blob
  public async toBlob(options?: ExportOptions): Promise<Blob | null> {
    return new Promise(async (resolve, reject) => {
      const workarea = this.editor.workareaHandler.getWorkarea();
      const staticCanvas = new StaticCanvas(undefined);
      // this.setDimensions(staticCanvas, frame);
      staticCanvas.setDimensions({
        width: workarea?.width,
        height: workarea?.height,
      });
      // await this.loadTemplate(staticCanvas, template, params);
      const json = this.canvas.toJSON();
      console.log('json ---> toBlob', json);
      await staticCanvas.loadFromJSON(json);
      const data = staticCanvas.toBlob(options);
      // return data
      resolve(data);
      console.log('导出完毕，执行销毁 staticCanvas toBlob');
      staticCanvas.dispose();
    });
  }

  private async loadTemplate(staticCanvas: StaticCanvas, template: any, params: Record<string, any>) {
    const { frame } = template;
    // this.setDimensions(staticCanvas, frame);
    // const objectImporter = new ObjectImporter();

    // for (const layer of template.layers) {
    //   const element = await objectImporter.import(layer, params);
    //   if (element) {
    //     staticCanvas.add(element);
    //   } else {
    //     console.log('UNABLE TO LOAD LAYER: ', layer);
    //   }
    // }
  }

  //   private setDimensions(staticCanvas: StaticCanvas, { width, height }: { width: number; height: number }) {
  //     staticCanvas.setWidth(width).setHeight(height);
  //   }

  // 导出base64
  //   public toDataURL = () => {
  //     return this.canvas.toDataURL({
  //       format: 'png',
  //       quality: 1,
  //       multiplier: 1,
  //     });
  //   };

  // 导出json
  public toJSON = () => {
    return this.canvas.toJSON();
  };
  // 导出对象（跟toJSON一样的没有区别）
  public toObject = () => {
    return this.canvas.toObject();
  };
}

export default RendererHandler;
