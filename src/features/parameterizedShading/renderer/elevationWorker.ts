import { decodeElevationTile } from '@shared/elevationTile.js';
import { type ElevationPart, enlargeElevation } from './enlargeElevation.js';

// Decodes an elevation tile for the shader, or enlarges a part of it: `NO_DATA`
// where there is no data.

export type ElevationJob = { bytes: Uint8Array; part?: ElevationPart };

// The shader takes anything at or below -1e38 as no data (`shadingShader.ts`):
// GLSL compilers may drop a NaN test.
const NO_DATA = -3.0e38;

self.onmessage = async (evt) => {
  const { id } = evt.data;

  try {
    const { bytes, part }: ElevationJob = evt.data.payload;

    const tile = await decodeElevationTile(bytes);

    const payload = part ? enlargeElevation(tile, part) : tile;

    const { heights } = payload;

    for (let i = 0; i < heights.length; i++) {
      if (Number.isNaN(heights[i])) {
        heights[i] = NO_DATA;
      }
    }

    self.postMessage({ id, payload }, [heights.buffer]);
  } catch (err) {
    self.postMessage({
      id,
      error: (err instanceof Error ? err.message : '') || 'decoding failed',
    });
  }
};
