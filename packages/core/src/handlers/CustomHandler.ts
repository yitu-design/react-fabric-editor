import Base from './Base';
import { HandlersOptions } from '../interface';
import { ActiveSelection, Textbox, FabricObject, InteractiveFabricObject } from 'fabric';

import { PROPERTIES_TO_INCLUDE } from '../constants';

FabricObject.customProperties = PROPERTIES_TO_INCLUDE;

class CustomHandler extends Base {
  constructor(props: HandlersOptions) {
    super(props);
    this.init();
  }

  init() {
    // 设置画布的选择框样式（框选时的矩形框）
    this.canvas.selectionColor = 'rgba(55, 130, 247, 0.15)';
    this.canvas.selectionBorderColor = '#3782F7';
    this.canvas.selectionLineWidth = 1.5;

    Textbox.ownDefaults = {
      ...Textbox.ownDefaults,
      _wordJoiners: /[\t\r]/, // 文字非空格不换行
      perPixelTargetFind: false, // 文字使用包围盒检测，不做像素穿透（更容易点击）
    };

    // ⚠️ 控制器主题必须设置在 InteractiveFabricObject.ownDefaults 上
    // 因为 fabric v6 构造函数中硬编码了:
    //   Object.assign(this, ..., InteractiveFabricObject.ownDefaults)
    // 如果只改 FabricObject.ownDefaults，会被 InteractiveFabricObject.ownDefaults 覆盖
    InteractiveFabricObject.ownDefaults = {
      ...InteractiveFabricObject.ownDefaults,
      // 边框样式
      borderColor: '#3782F7', // 选中时边框颜色
      // 控制点样式
      cornerColor: '#ffffff', // 控制点填充颜色（白色）
      cornerStrokeColor: '#3782F7', // 控制点边框颜色
      cornerStyle: 'rect', // 控制点形状: 'rect' | 'circle'
      cornerSize: 10,
      transparentCorners: false, // 控制点不透明（显示填充色）
      objectCaching: false,
      borderScaleFactor: 2,
      perPixelTargetFind: true, // 像素穿透检测（Textbox 单独关闭）
    };

    // 多选（ActiveSelection）时也应用同样的主题风格，使用虚线边框区分于单选
    ActiveSelection.ownDefaults = {
      ...ActiveSelection.ownDefaults,
      // 边框样式
      borderColor: '#3782F7', // 边框颜色
      borderDashArray: [5, 5], // 虚线样式 [线段长度, 间隔长度]
      // borderScaleFactor: 20, // 边框粗细
      // 控制点样式
      cornerColor: '#ffffff', // 控制点填充颜色（白色）
      cornerStrokeColor: '#3782F7', // 控制点边框颜色
      cornerStyle: 'rect', // 控制点形状: 'rect' | 'circle'
      transparentCorners: false, // 控制点不透明（显示填充色）
    };
  }
}

export default CustomHandler;
