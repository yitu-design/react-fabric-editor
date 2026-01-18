import Base from './Base';
import { FabricObject, StaticCanvas } from 'fabric';
FabricObject.customProperties = ['name', 'id', 'locked'];

// 渲染处理器
class RendererHandler extends Base {
  public async render(template: any) {
    return await this.toDataURL(template, {});
  }
  public async toDataURL(template?: any, params?: Record<string, any>): Promise<Blob | null> {
    return new Promise(async (resolve, reject) => {
      const staticCanvas = new StaticCanvas(undefined, {
        width: this.editor.workareaHandler.getWorkarea()?.width,
        height: this.editor.workareaHandler.getWorkarea()?.height,
      });
      const json = this.canvas.toJSON();
      console.log('json ---> ', json);
      //   this.setDimensions(staticCanvas, frame);
      await staticCanvas.loadFromJSON(json);
      //   await this.loadTemplate(staticCanvas, template, params);
      // IF CONTAINS VIDEO, add await
      const data = staticCanvas.toBlob({
        format: 'png',
        quality: 1,
        multiplier: 1,
      });
      // return data
      resolve(data);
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
  // 导出blob
  public toBlob = () => {
    return this.canvas.toBlob({
      format: 'png',
      quality: 1,
      multiplier: 1,
    });
  };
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
