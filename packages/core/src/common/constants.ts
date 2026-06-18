import type { EditorConfig } from './interfaces';

export const PROPERTIES_TO_INCLUDE = [
  'id',
  'name',
  'selectable', // 可选择
  'hasControls', // 是否显示控制器
  'lockMovementX',
  'lockMovementY',
  // 'lockRotation',
  // 'lockScalingX',
  // 'lockScalingY',
  'editable', // 文本是否可编辑
  'locked',
  '__strokeOptions', // 图片轮廓描边配置
];

export const defaultEditorConfig: EditorConfig = {
  id: 'random_id_12',
  propertiesToInclude: PROPERTIES_TO_INCLUDE,
  background: '#ecf0f1', // 这个背景色可能没用，因为会裁剪canvas
  size: {
    width: 1200,
    height: 900,
  },
  workareaConfig: {
    width: 750,
    height: 1250,
    background: '#ffffff',
  },
};
