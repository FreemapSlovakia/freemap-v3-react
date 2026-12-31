import { describe, expect, it } from 'vitest';
import { canRingSnapTo } from './enclosingPolygon.js';

describe('canRingSnapTo', () => {
  const geometry = {
    type: 'Polygon' as const,
    coordinates: [
      [
        [0, 0],
        [3, 1],
        [3, 4],
        [0, 0],
      ],
    ],
  };

  it('keeps a hole inside the outline, off its sides and corners', () => {
    expect(canRingSnapTo(geometry, 1, { lat: 1.5, lon: 2 })).toBe(true);

    expect(canRingSnapTo(geometry, 1, { lat: 1.5, lon: 362 })).toBe(true);

    expect(canRingSnapTo(geometry, 1, { lat: 1, lon: 3 })).toBe(false);

    expect(canRingSnapTo(geometry, 1, { lat: 2, lon: 3 - 1e-12 })).toBe(false);

    expect(canRingSnapTo(geometry, 1, { lat: 2, lon: 3.1 })).toBe(false);
  });

  it("keeps a multi-polygon's hole inside its own polygon", () => {
    const hole = [
      [2, 2],
      [2.1, 2],
      [2.1, 2.1],
      [2, 2],
    ];

    const far = geometry.coordinates[0]!.map(([lon, lat]) => [lon! + 10, lat!]);

    const multi = {
      type: 'MultiPolygon' as const,
      coordinates: [
        [...geometry.coordinates, hole],
        [far, hole],
      ],
    };

    expect(canRingSnapTo(multi, 1, { lat: 1.5, lon: 2 })).toBe(true);

    expect(canRingSnapTo(multi, 1, { lat: 1, lon: 3 })).toBe(false);

    expect(canRingSnapTo(multi, 3, { lat: 1.5, lon: 12 })).toBe(true);

    expect(canRingSnapTo(multi, 3, { lat: 1.5, lon: 2 })).toBe(false);

    expect(canRingSnapTo(multi, 2, { lat: 1, lon: 3 })).toBe(true);
  });

  it('lets the outline snap anywhere', () => {
    expect(canRingSnapTo(geometry, 0, { lat: 2, lon: 3.1 })).toBe(true);
  });
});
