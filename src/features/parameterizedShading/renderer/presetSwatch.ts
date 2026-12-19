import type { Shading } from '../model/Shading.js';
import {
  createElevationTexture,
  createShadingProgram,
  drawShading,
  uploadElevation,
} from './shadingRenderer.js';

/** A shading's mean colour, `rgb` 0–255 straight, `alpha` 0–1. */
export type Swatch = { rgb: [number, number, number]; alpha: number };

const ROWS = 128;

// Wide enough for every preset's radius.
const BORDER = 32;

const SIDE = ROWS + 2 * BORDER;

// Near 48° N at z15; with 128 rows a pixel is about 6.4 m.
const COORDS = { z: 15, x: 0, y: 11_272 };

/**
 * Hills from 400 to 1000 m with valleys, ridges and some roughness, crossing
 * 500 m, where the contour and fog presets draw by default.
 */
function sampleTerrain(): Float32Array {
  const heights = new Float32Array(SIDE * SIDE);

  let seed = 12_345;

  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;

      heights[y * SIDE + x] =
        700 +
        300 * Math.sin(x / 70) * Math.cos(y / 55) +
        15 * Math.sin(x / 9 + y / 13) +
        (seed / 2 ** 32) * 2;
    }
  }

  return heights;
}

/**
 * Each shading's mean colour over sample terrain, drawn by the browser's own
 * shader; undefined where it can't draw.
 */
export function renderSwatches(shadings: Shading[]): Swatch[] | undefined {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2');

  if (!gl) {
    return undefined;
  }

  try {
    const program = createShadingProgram(gl);

    const elevation = createElevationTexture(gl);

    uploadElevation(gl, elevation, {
      heights: sampleTerrain(),
      side: SIDE,
      border: BORDER,
    });

    const target = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_2D, target);

    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, ROWS, ROWS);

    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());

    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      target,
      0,
    );

    // The elevation must be what unit 0 holds while drawing.
    gl.activeTexture(gl.TEXTURE0);

    gl.bindTexture(gl.TEXTURE_2D, elevation);

    const pixels = new Uint8Array(ROWS * ROWS * 4);

    return shadings.map((shading) => {
      drawShading(gl, program, shading, COORDS, BORDER, ROWS);

      gl.readPixels(0, 0, ROWS, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

      const sum = [0, 0, 0, 0];

      for (let i = 0; i < pixels.length; i++) {
        sum[i % 4] += pixels[i];
      }

      // Premultiplied, so the colour is the sum over the alpha's.
      const a = sum[3];

      return {
        rgb: [0, 1, 2].map((c) =>
          a > 0 ? Math.round((sum[c] / a) * 255) : 0,
        ) as Swatch['rgb'],
        alpha: a / 255 / (ROWS * ROWS),
      };
    });
  } catch (err) {
    console.error(err);

    return undefined;
  } finally {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
