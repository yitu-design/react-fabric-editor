import { describe, expect, it } from 'vitest';
import { createFabricFilters, KNOWN_IMAGE_FILTERS } from '../renderer/fabric/image-filters';

describe('图片滤镜', () => {
  it('已知滤镜都能实例化，未知类型跳过，Blur 缺省 0.3', () => {
    const built = createFabricFilters([
      ...KNOWN_IMAGE_FILTERS.map(type => ({ type })),
      { type: 'technicolor' },
      { type: 'NotAFilter' },
      { type: 'Blur' },
    ]);
    expect(built).toHaveLength(KNOWN_IMAGE_FILTERS.length + 2);
    expect(built.map(filter => filter.type)).toEqual([...KNOWN_IMAGE_FILTERS, 'Technicolor', 'Blur']);
    expect((built.at(-1) as { blur?: number }).blur).toBe(0.3);
  });
});
