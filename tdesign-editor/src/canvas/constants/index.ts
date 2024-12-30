export const PROPERTIES_TO_INCLUDE = [
  'id',
  'name',
  'selectable', // 可选择
  'hasControls', // 是否显示控制器
  'linkData', // 自定义的数据
  /**
   * 锁需要的属性
   */
  'lockMovementX',
  'lockMovementY',
  'lockRotation',
  'lockScalingX',
  'lockScalingY',
  'editable',
  // 'evented',

  /**
   * 自定义的滤镜属性
   */
  'shadowEnabled',
  // 有参数滤镜
  'blurEnabled',
  'blurRadius',
  'brightnessEnabled',
  'brightness',
  'grayscaleEnabled',
  // 无参数滤镜
  'sepiaEnabled',
  // 图片圆角
  'cornerRadius',
  // 蒙版
  'clipSrc',
];
