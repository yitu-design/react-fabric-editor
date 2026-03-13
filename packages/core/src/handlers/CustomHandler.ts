import Base from './Base';
import { HandlersOptions } from '../interface';
import { ActiveSelection, Textbox, FabricObject } from 'fabric';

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
    };

    FabricObject.ownDefaults = {
      ...FabricObject.ownDefaults,
      // 控制点样式
      cornerColor: '#ffffff', // 控制点填充颜色
      cornerStrokeColor: '#3782F7', // 控制点边框颜色
      transparentCorners: false, // 控制点是否透明
    };

    // 方法 1: 使用 ownDefaults 设置 ActiveSelection 的默认样式（推荐）
    ActiveSelection.ownDefaults = {
      ...ActiveSelection.ownDefaults,
      // 边框样式
      borderColor: '#3782F7', // 边框颜色
      borderDashArray: [5, 5], // 虚线样式 [线段长度, 间隔长度]
      borderScaleFactor: 1.5, // 边框粗细
      // borderOpacityWhenMoving: 1, // 移动时边框透明度

      // 控制点样式
      cornerColor: '#ffffff', // 控制点填充颜色
      cornerStrokeColor: '#3782F7', // 控制点边框颜色
      // cornerSize: 12, // 控制点大小
      // cornerStyle: 'circle', // 控制点样式: 'rect' | 'circle'
      transparentCorners: false, // 控制点是否透明

      // 旋转和缩放行为
      // centeredScaling: false, // 是否从中心缩放
      // centeredRotation: true, // 是否从中心旋转
    };
  }
}

export default CustomHandler;
