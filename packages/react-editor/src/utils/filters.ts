export const IMAGE_FILTERS = [
  { type: 'Blur', key: 'blur', label: 'blur', initial: 0.5, min: 0, max: 1, step: 0.1 },
  { type: 'Brightness', key: 'brightness', label: 'brightness', initial: 0.05, min: -1, max: 1, step: 0.01 },
  { type: 'Contrast', key: 'contrast', label: 'contrast', initial: 0.25, min: -1, max: 1, step: 0.01 },
  { type: 'Saturation', key: 'saturation', label: 'saturation', initial: 1, min: -1, max: 1, step: 0.01 },
  { type: 'Vibrance', key: 'vibrance', label: 'vibrance', initial: 1, min: -1, max: 1, step: 0.01 },
  { type: 'HueRotation', key: 'rotation', label: 'hueRotation', initial: -0.5, min: -1, max: 1, step: 0.01 },
  { type: 'Noise', key: 'noise', label: 'noise', initial: 30, min: 0, max: 1000, step: 1 },
  { type: 'Pixelate', key: 'blocksize', label: 'pixelate', initial: 10, min: 1, max: 100, step: 1 },
] as const;

export type ImageFilterControl = (typeof IMAGE_FILTERS)[number];
