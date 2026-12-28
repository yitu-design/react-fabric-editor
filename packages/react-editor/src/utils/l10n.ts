import { observable, action, toJS } from 'mobx';

/**
 * 默认翻译配置对象
 *  - 默认是英语
 */
const translations = observable({
  toolbar: {
    undo: 'Undo',
    redo: 'Redo',
    duration: 'Duration',
    opacity: 'Opacity',
    effects: 'Effects',
    blur: 'Blur',
    textBackground: 'Background',
    backgroundCornerRadius: 'Corner radius',
    backgroundOpacity: 'Opacity',
    backgroundPadding: 'Padding',
    backgroundColor: 'Background color',
    brightness: 'Brightness',
    filters: 'Filters',
    sepia: 'Sepia',
    grayscale: 'Grayscale',
    contrast: 'Contrast',
    saturation: 'Saturation',
    vibrance: 'Vibrance',
    hueRotation: 'Hue Rotation',
    noise: 'Noise',
    pixelate: 'Pixelate',
    textStroke: 'Text Stroke',
    imageStroke: 'Image Stroke',
    shadow: 'Shadow',
    border: 'Border',
    cornerRadius: 'Corner Radius',

    textleft: 'Text align left',
    textcenter: 'Text align center',
    textright: 'Text align right',
    textjustify: 'Text align justify',
    textBold: 'Bold',
    textItalic: 'Italic',
    textUnderline: 'Underline',
    textStrikethrough: 'Strikethrough',
    splitByGrapheme: 'Split by grapheme',

    position: 'Position',
    layering: 'Layering',
    toForward: 'To Front',
    up: 'Forward',
    down: 'Backward',
    toBottom: 'To back',
    alignLeft: 'Align left',
    alignCenter: 'Align center',
    alignRight: 'Align right',
    alignTop: 'Align top',
    alignMiddle: 'Align middle',
    alignBottom: 'Align bottom',

    flip: 'Flip',
    flipHorizontally: 'Flip horizontally',
    flipVertically: 'Flip vertically',
    fitToBackground: 'Fit to page',
    removeBackground: 'Remove background',
    removeBackgroundTitle: 'Remove background from image',
    cancelRemoveBackground: 'Cancel',
    confirmRemoveBackground: 'Confirm',
    eraserPen: 'Eraser pen',
    eraserPenTitle: 'Remove with an eraser tool',
    cancelEraserPen: 'Cancel',
    confirmEraserPen: 'Confirm',
    crop: 'Crop',
    cropDone: 'Done',
    cropCancel: 'Cancel',
    clip: 'Apply mask',
    removeClip: 'Remove mask',
    removeMask: 'Remove mask',

    transparency: 'Transparency',
    lockedDescription: 'Object is locked.',
    unlockedDescription: 'Object is unlocked.',
    removeElements: 'Remove elements',
    duplicateElements: 'Duplicate elements',
    download: 'Download',
    saveAsImage: 'Save as image',
    saveAsPDF: 'Save as PDF',
    lineHeight: 'Line height',
    letterSpacing: 'Letter spacing',
    offsetX: 'Offset X',
    offsetY: 'Offset Y',
    color: 'Color',

    selectable: 'Selectable',
    draggable: 'Draggable',
    removable: 'Removable',
    resizable: 'Resizable',
    contentEditable: 'Can change content',
    styleEditable: 'Can change style',
    alwaysOnTop: 'Always on top',
    showInExport: 'Show in export',
    ungroupElements: 'Ungroup',
    groupElements: 'Group',

    ruler: 'Ruler & guides',
    rulerShow: 'Show ruler and guides',
    rulerClear: 'Clear guides',

    lineSize: 'Line size',
    fade: 'Fade',
    move: 'Move',
    zoom: 'Zoom',
    rotate: 'Rotate',
    none: 'None',
    bounce: 'Bounce',
    blink: 'Blink',
    strength: 'Strength',
    spaceEvenly: 'Space evenly',
    horizontalDistribution: 'Horizontally',
    verticalDistribution: 'Vertically',
    strokeWidth: 'Stroke Width',
    strokeSettings: 'Stroke Settings',
    strokeAlign: 'Position',
    strokeAlignInside: 'Inside',
    strokeAlignCenter: 'Center',
    strokeAlignOutside: 'Outside',
    strokeJoin: 'Corners',
    strokeJoinMiter: 'Sharp',
    strokeJoinRound: 'Round',
    strokeJoinBevel: 'Bevel',
    strokeCap: 'Ends',
    strokeCapButt: 'Flat',
    strokeCapRound: 'Round',
    strokeCapSquare: 'Square',
    lineEnds: 'Line ends',
    lineStart: 'Start',
    lineEnd: 'End',
    markerNone: 'None',
    markerArrow: 'Arrow',
    markerTriangle: 'Solid arrow',
    markerCircle: 'Dot',
    swapLineEnds: 'Swap ends',
    replaceShape: 'Replace shape',
    shapeParams: 'Shape settings',
    shapeSides: 'Sides',
    shapePoints: 'Points',
    shapeInnerRatio: 'Inner radius %',
    colorPicker: {
      solid: 'Solid',
      linear: 'Linear',
      angle: 'Angle',
    },
    aiText: {
      aiWrite: 'AI write',
      rewrite: 'Rewrite',
      shorten: 'Shorten',
      continue: 'Continue writing',
      proofread: 'Proofread',
      tones: 'Tones',
      friendly: 'Friendly',
      professional: 'Professional',
      humorous: 'Humorous',
      formal: 'Formal',
      customPrompt: 'Custom prompt',
      generatedResult: 'Generated result',
      cancel: 'Cancel',
      generate: 'Generate',
      back: 'Back',
      tryAgain: 'Try Again',
      insert: 'Insert',
      promptPlaceholder: 'Describe what you want to generate',
    },

    addImage: 'Add image',
    addText: 'Add text',
    fileType: 'File type',
    quality: 'Quality',
    multiplier: 'Multiplier',
    size: 'Size',
    downloadJsonHint: 'JSON saves the editable project. Re-open it later to keep working.',
  },
  workspace: {
    pages: 'Pages',
    noPages: 'There are no pages yet...',
    addPage: 'Add page',
    removePage: 'Remove page',
    duplicatePage: 'Duplicate page',
    moveUp: 'Move up',
    moveDown: 'Move down',
  },
  scale: {
    reset: 'Reset',
  },
  error: {
    removeBackground: 'Ops! Something went wrong. Background can not be removed.',
  },
  sidePanel: {
    templates: 'Templates',
    searchTemplatesWithSameSize: 'Show templates with the same size',
    searchPlaceholder: 'Search...',
    otherFormats: 'Other formats',
    noResults: 'No results',
    error: 'Loading is failed...',
    text: 'Text',
    uploadFont: 'Upload font',
    myFonts: 'My fonts',
    photos: 'Photos',
    videos: 'Videos',
    animations: 'Animations',
    effects: 'Effects',
    elements: 'Elements',
    shapes: 'Shapes',
    lines: 'Lines',
    shapeGroups: { basic: 'Basic', rect: 'Rectangles', common: 'Common shapes' },
    drawOnCanvas: 'Draw on canvas',
    drawOnCanvasTip: 'Pick a shape, then drag on the canvas. Shift keeps proportions, Alt draws from the center, Esc cancels.',
    upload: 'Upload',
    uploadImage: 'Add file',
    uploadTip: 'Upload your assets',
    background: 'Background',
    resize: 'Resize',
    layers: 'Layers',
    layerTypes: {
      image: 'Image',
      text: 'Text',
      svg: 'SVG',
      line: 'Line',
      figure: 'Figure',
      group: 'Group',
    },
    layersTip: 'Elements on your active page:',
    noLayers: 'No elements on the page...',
    namePlaceholder: 'Type element name...',
    useMagicResize: 'Use magic resize',
    clipImage: 'Mask image',
    width: 'Width',
    height: 'Height',
    magicResizeDescription: 'Magic resize will automatically resize and move all elements on the canvas',
    headerText: 'Header',
    createHeader: 'Create header',
    subHeaderText: 'Sub Header',
    createSubHeader: 'Create sub header',
    bodyText: 'Body text',
    createBody: 'Create body text',

    units: 'Units',
    dpi: 'DPI',
    idphoto: 'ID Photo',
    idphotoTitle: 'ID Photo Layout',
    idphotoTip: 'Please use {size} photo paper for printing',
    inpaint: 'Inpaint',
    inpaintTitle: 'Manual Erase',
    inpaintDesc: 'Manually select area to erase',
    inpaintModeBrush: 'Brush',
    inpaintModeRect: 'Rect',
    inpaintModeLasso: 'Lasso',
    inpaintModeEraser: 'Eraser',
    inpaintUndo: 'Undo',
    inpaintRedo: 'Redo',
    inpaintClear: 'Clear',
    inpaintConfirm: 'Confirm Erase',
    inpaintInitializing: 'Initializing eraser...',
    inpaintProcessing: 'AI processing, please wait...',
    inpaintSuccess: 'Erase successful',
    inpaintExportFailed: 'Export failed',
  },
  // contextMenu: {
  //   duplicate: 'Duplicate',
  //   remove: 'Remove',
  //   lock: 'Lock',
  //   unlock: 'Unlock',
  //   copy: 'Copy',
  //   paste: 'Paste',
  //   copyStyle: 'Copy style',
  //   moveUp: 'Move up',
  //   moveDown: 'Move down',
  //   moveBack: 'Move back',
  //   moveForward: 'Move forward',
  // },
  topbar: {
    newDesign: 'Create new design',
    language: 'Language',
    editableTextPlaceholder: 'Design name',
    statusLoading: 'Loading...',
    statusSave: 'Save',
    statusSaved: 'Saved',
    statusHasChanges: 'Unsaved changes',
    statusSaving: 'Saving...',
  },
});

/**
 * 检查值是否为对象
 * @param {any} value - 要检查的值
 * @returns {boolean}
 */
function isObject(value: unknown) {
  return value && typeof value === 'object';
}

/**
 * 深度合并对象（将 source 合并到 target）
 * @param {object} target - 目标对象
 * @param {object} source - 源对象
 */
function deepMerge<T extends Record<string, unknown>>(target: T, source: Partial<T>): void {
  Object.keys(source).forEach(key => {
    const targetValue = target[key];
    const sourceValue = source[key as keyof T];

    if (isObject(sourceValue) && isObject(targetValue)) {
      deepMerge(targetValue as Record<string, unknown>, sourceValue as Record<string, unknown>);
    } else if (sourceValue !== undefined) {
      (target as Record<string, unknown>)[key] = sourceValue;
    }
  });
}

/**
 * 验证翻译对象，检查是否有缺失的翻译项
 * @param {object} userTranslations - 用户提供的翻译
 * @param {object} defaultTranslations - 默认翻译
 * @param {string} path - 当前路径（用于日志）
 */
function validateTranslations(userTranslations: Record<string, unknown>, defaultTranslations: Record<string, unknown>, path: string = ''): void {
  Object.keys(defaultTranslations).forEach(key => {
    const defaultValue = defaultTranslations[key];
    const fullPath = path ? `${path}.${key}` : key;

    if (isObject(defaultValue)) {
      const userValue = userTranslations[key];
      if (isObject(userValue)) {
        validateTranslations(userValue as Record<string, unknown>, defaultValue as Record<string, unknown>, fullPath);
      } else {
        console.warn(`Missing nested translation object at '${fullPath}'`);
      }
    } else if (userTranslations[key] === undefined) {
      console.warn(`Missing translation '${fullPath}'`);
    }
  });
}

/**
 * 设置/更新翻译
 * @param {object} newTranslations - 新的翻译对象
 * @param {object} options - 配置选项
 * @param {boolean} options.validate - 是否验证翻译完整性
 */
export const setTranslations = action((newTranslations: any, { validate = false } = {}) => {
  if (validate) {
    validateTranslations(newTranslations, translations);
  }
  deepMerge(translations, newTranslations);
});

/**
 * 获取所有翻译（返回普通 JS 对象）
 * @returns {object}
 */
export const getTranslations = () => toJS(translations);

/**
 * 已警告过的缺失翻译（避免重复警告）
 */
const warnedMissingKeys: Record<string, boolean> = {};

/**
 * 根据路径获取嵌套对象的值
 * @param {object} obj - 对象
 * @param {string} path - 点分隔的路径，如 'toolbar.opacity'
 * @returns {any}
 */
function getNestedValue(obj: Record<string, unknown>, path: string) {
  const keys = path.split('.');
  let current: unknown = obj;

  for (const key of keys) {
    if (current == null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }

  return current;
}

/**
 * 获取翻译文本
 * @param {string} key - 翻译键，如 'toolbar.opacity'
 * @returns {string} 翻译文本，如果不存在则返回格式化后的键名
 */
export const translate = (key: string): string => {
  const value = getNestedValue(translations, key);

  // 找到翻译，直接返回
  if (value !== undefined) {
    return value as string;
  }

  // 未找到翻译，警告一次
  if (!warnedMissingKeys[key]) {
    warnedMissingKeys[key] = true;
    console.warn(`Missing translation '${key}'`);
  }

  // 返回键名的最后一部分，首字母大写作为后备
  const parts = key.split('.');
  const fallback = parts[parts.length - 1] || ' ';
  return fallback.charAt(0).toUpperCase() + fallback.slice(1);
};
