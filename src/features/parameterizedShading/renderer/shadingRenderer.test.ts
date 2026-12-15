import { describe, expect, it } from 'vitest';
import { packShadingBlock, SHADING_BLOCK_BYTES } from './shadingRenderer.js';

describe('packShadingBlock', () => {
  const block = packShadingBlock(
    {
      backgroundColor: [255, 0, 51, 0.5],
      components: [
        {
          id: 1,
          type: 'contours',
          contrast: 1,
          brightness: 0,
          interval: 10,
          lineWidth: 1.5,
          colorStops: [{ value: 0, color: [0, 0, 0, 1] }],
        },
        {
          id: 2,
          type: 'sky-view',
          skyMode: 'neg',
          exaggeration: 2,
          radius: 7,
          radiusUnit: 'px',
          contrast: 1,
          brightness: 0,
          colorStops: [
            { value: 0, color: [0, 0, 0, 0] },
            { value: 90, color: [255, 255, 255, 1] },
          ],
        },
      ],
    },
    12,
    1400,
    16,
  );

  const v = new DataView(block);

  const u32 = (word: number) => v.getUint32(word * 4, true);

  const f32 = (word: number) => v.getFloat32(word * 4, true);

  it('has the std140 size', () => {
    expect(block.byteLength).toBe(SHADING_BLOCK_BYTES);
    expect(SHADING_BLOCK_BYTES).toBe(4512);
  });

  it('writes the header', () => {
    expect([u32(0), u32(1), u32(2), u32(3)]).toEqual([2, 12, 1400, 16]);
    expect(f32(4)).toBe(1);
    expect(f32(6)).toBeCloseTo(0.2);
    expect(f32(7)).toBe(0.5);
  });

  it('puts each component and its stops at their offsets', () => {
    const second = 8 + 140;

    expect(u32(8)).toBe(7);
    expect(f32(8 + 7)).toBe(10);
    expect(u32(second)).toBe(8);
    expect(f32(second + 5)).toBe(2);
    expect(u32(second + 6)).toBe(2);
    expect(u32(second + 9)).toBe(7);
    expect(u32(second + 10)).toBe(2);
    expect(f32(second + 12 + 8)).toBe(90);
    expect(f32(second + 12 + 8 + 4 + 3)).toBe(1);
  });
});
