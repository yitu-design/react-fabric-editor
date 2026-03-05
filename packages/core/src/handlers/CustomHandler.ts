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

    // 方法 1: 使用 ownDefaults 设置 ActiveSelection 的默认样式（推荐）
    ActiveSelection.ownDefaults = {
      ...ActiveSelection.ownDefaults,
      // 边框样式
      // borderColor: '#3782F7', // 边框颜色
      borderDashArray: [5, 5], // 虚线样式 [线段长度, 间隔长度]
      // borderScaleFactor: 2, // 边框粗细
      // borderOpacityWhenMoving: 1, // 移动时边框透明度

      // 控制点样式
      // cornerColor: '#ffffff', // 控制点填充颜色
      // cornerStrokeColor: '#3782F7', // 控制点边框颜色
      // cornerSize: 12, // 控制点大小
      // cornerStyle: 'circle', // 控制点样式: 'rect' | 'circle'
      // transparentCorners: false, // 控制点是否透明

      // 旋转和缩放行为
      // centeredScaling: false, // 是否从中心缩放
      // centeredRotation: true, // 是否从中心旋转
    };

    // 方法 2: 直接修改 prototype（兼容旧版写法）
    // ActiveSelection.prototype.borderDashArray = [5, 5];
    // ActiveSelection.prototype.borderColor = '#3782F7';

    this.canvas.on('mouse:over', event => {
      const target = event.target;
      if (target && target.id !== 'workarea') {
        const ctx = this.canvas.getContext();
        let drawText = '双击编辑文字';
        if (target.type === 'textbox') {
          const vpt = this.canvas.viewportTransform;
          // 获取对象坐标（不含 viewport 变换）
          const bound = target.getBoundingRect();
          // 应用 viewport 变换后的实际屏幕坐标
          const left = bound.left * vpt[0] + vpt[4];
          const top = bound.top * vpt[3] + vpt[5];
          const tooltipPadding = 17.5;
          const tooltipHeight = 30;
          const tooltipGap = 10;

          ctx.save();
          ctx.font = '14px Microsoft YaHei';
          const { width } = ctx.measureText(drawText);
          const tooltipWidth = width + tooltipPadding * 2;
          const tooltipX = left;
          const tooltipY = top - tooltipHeight - tooltipGap;

          this.roundRect(tooltipX, tooltipY, tooltipWidth, tooltipHeight, 4);
          ctx.fillStyle = '#fff';
          ctx.textBaseline = 'top';
          ctx.fillText(drawText, tooltipX + tooltipPadding, tooltipY + 8);
          ctx.restore();
        }

        target._renderControls(ctx, { hasControls: false });
      }
    });
  }

  // 画线
  private roundRect = (x: number, y: number, w: number, h: number, radius: number) => {
    const ctx = this.canvas.getContext();
    const r = x + w;
    const b = y + h;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(r - radius, y);
    ctx.quadraticCurveTo(r, y, r, y + radius);
    ctx.lineTo(r, y + h - radius);
    ctx.quadraticCurveTo(r, b, r - radius, b);
    ctx.lineTo(x + radius, b);
    ctx.quadraticCurveTo(x, b, x, b - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.stroke();
    ctx.fillStyle = '#000';
    ctx.fill();
  };
}

export default CustomHandler;
