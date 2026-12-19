import type { ElevationTile } from '@shared/elevationTile.js';
import {
  type Color,
  CURVATURE_MODES,
  componentRadius,
  MAX_COLOR_STOPS,
  MAX_SHADING_COMPONENTS,
  ROUGHNESS_MODES,
  SHADING_COMPONENT_TYPES,
  type Shading,
  type ShadingComponent,
  SKY_MODES,
} from '../model/Shading.js';
import {
  SHADING_FRAGMENT_SHADER,
  SHADING_VERTEX_SHADER,
} from './shadingShader.js';

/** The elevation tile's own XYZ, rows from the north. */
export type TileCoords = { z: number; x: number; y: number };

// std140 `Shading` block: an 8-word header, then per component 12 words and
// 16 stops of 8 words each (value, 3 pad, rgba).
const STOP_BYTES = 8 * 4;

const COMPONENT_BYTES = 12 * 4 + MAX_COLOR_STOPS * STOP_BYTES;

export const SHADING_BLOCK_BYTES =
  8 * 4 + MAX_SHADING_COMPONENTS * COMPONENT_BYTES;

// Packed into one buffer, used at once: a tile per call.
const block = new ArrayBuffer(SHADING_BLOCK_BYTES);

const blockView = new DataView(block);

/** The shader's `mode`. */
function componentMode(component: ShadingComponent) {
  switch (component.type) {
    case 'sky-view':
      return SKY_MODES.indexOf(component.skyMode);
    case 'roughness':
      return ROUGHNESS_MODES.indexOf(component.roughnessMode);
    case 'surface-curvature':
      return CURVATURE_MODES.indexOf(component.curvatureMode);
    default:
      return 0;
  }
}

/** The `Shading` uniform block for elevation tile `z`/`y` with `border`. */
export function packShadingBlock(
  shading: Shading,
  z: number,
  y: number,
  border: number,
): ArrayBuffer {
  new Uint8Array(block).fill(0);

  let offset = 0;

  const u32 = (v: number) => {
    blockView.setUint32(offset, v, true);

    offset += 4;
  };

  const f32 = (v: number) => {
    blockView.setFloat32(offset, v, true);

    offset += 4;
  };

  const color = (c: Color) => {
    f32(c[0] / 255);
    f32(c[1] / 255);
    f32(c[2] / 255);
    f32(c[3]);
  };

  const components = shading.components.slice(0, MAX_SHADING_COMPONENTS);

  u32(components.length);
  u32(z);
  u32(y);
  u32(border);
  color(shading.backgroundColor);

  for (const [i, component] of components.entries()) {
    offset = 8 * 4 + i * COMPONENT_BYTES;

    u32(SHADING_COMPONENT_TYPES.indexOf(component.type));
    f32('azimuth' in component ? component.azimuth : NaN);
    f32('elevation' in component ? component.elevation : NaN);
    f32(component.contrast);
    f32(component.brightness);
    f32('exaggeration' in component ? component.exaggeration : 1);

    const stops = component.colorStops.slice(0, MAX_COLOR_STOPS);

    u32(stops.length);
    f32(
      component.type === 'contours'
        ? component.interval
        : component.type === 'local-dominance'
          ? component.observerHeight
          : NaN,
    );
    f32('lineWidth' in component ? component.lineWidth : NaN);
    u32(componentRadius(component, z, y));
    u32(componentMode(component));
    offset += 4;

    for (const stop of stops) {
      f32(stop.value);
      offset += 3 * 4;
      color(stop.color);
    }
  }

  return block;
}

function compile(gl: WebGL2RenderingContext, type: GLenum, source: string) {
  const shader = gl.createShader(type);

  if (!shader) {
    throw new Error('createShader failed');
  }

  gl.shaderSource(shader, source);

  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`Shader compile failed: ${gl.getShaderInfoLog(shader)}`);
  }

  return shader;
}

export type ShadingProgram = {
  program: WebGLProgram;
  ubo: WebGLBuffer;
  outSizeLocation: WebGLUniformLocation;
  elevLocation: WebGLUniformLocation | null;
};

function link(gl: WebGL2RenderingContext, fragmentShader: string) {
  const program = gl.createProgram();

  const shaders = [
    compile(gl, gl.VERTEX_SHADER, SHADING_VERTEX_SHADER),
    compile(gl, gl.FRAGMENT_SHADER, fragmentShader),
  ];

  for (const shader of shaders) {
    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);

  for (const shader of shaders) {
    gl.deleteShader(shader);
  }

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Shader link failed: ${gl.getProgramInfoLog(program)}`);
  }

  return program;
}

/** The shading program and its uniform buffer, in the map's context. */
export function createShadingProgram(
  gl: WebGL2RenderingContext,
): ShadingProgram {
  const program = link(gl, SHADING_FRAGMENT_SHADER);

  const blockIndex = gl.getUniformBlockIndex(program, 'Shading');

  const blockSize = gl.getActiveUniformBlockParameter(
    program,
    blockIndex,
    gl.UNIFORM_BLOCK_DATA_SIZE,
  );

  if (blockSize !== SHADING_BLOCK_BYTES) {
    throw new Error(
      `Shading block is ${blockSize} bytes, packed ${SHADING_BLOCK_BYTES}`,
    );
  }

  gl.uniformBlockBinding(program, blockIndex, 0);

  const outSizeLocation = gl.getUniformLocation(program, 'outSize');

  if (!outSizeLocation) {
    throw new Error('outSize uniform not found');
  }

  const ubo = gl.createBuffer();

  gl.bindBuffer(gl.UNIFORM_BUFFER, ubo);

  gl.bufferData(gl.UNIFORM_BUFFER, SHADING_BLOCK_BYTES, gl.DYNAMIC_DRAW);

  return {
    program,
    ubo,
    outSizeLocation,
    elevLocation: gl.getUniformLocation(program, 'elev'),
  };
}

const IMAGE_FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D image;

out vec4 fragColor;

void main() {
  fragColor = texelFetch(image, ivec2(gl_FragCoord.xy), 0);
}
`;

/** Draws an image as large as the framebuffer over what it holds. */
export function createImageProgram(gl: WebGL2RenderingContext): WebGLProgram {
  return link(gl, IMAGE_FRAGMENT_SHADER);
}

/** `canvas` as a texture `createImageProgram` draws, bound to unit 0. */
export function createImageTexture(
  gl: WebGL2RenderingContext,
  canvas: OffscreenCanvas,
): WebGLTexture {
  gl.activeTexture(gl.TEXTURE0);

  // Unfiltered, as `texelFetch` reads it.
  const texture = createElevationTexture(gl);

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);

  return texture;
}

/** Draws the texture bound to unit 0 over the shaded tile in the framebuffer. */
export function drawImage(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
): void {
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL, not a React hook
  gl.useProgram(program);

  gl.enable(gl.BLEND);

  gl.blendEquation(gl.FUNC_ADD);

  // Premultiplied, as the shading is.
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.disable(gl.BLEND);
}

/** A texture for elevation, filled by `uploadElevation`. */
export function createElevationTexture(
  gl: WebGL2RenderingContext,
): WebGLTexture {
  const texture = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_2D, texture);

  // R32F isn't filterable: anything but NEAREST leaves the texture incomplete.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  return texture;
}

/** `tile`, its no data marked by `elevationWorker`, into `texture`, bound to unit 0. */
export function uploadElevation(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture,
  tile: ElevationTile,
): void {
  gl.activeTexture(gl.TEXTURE0);

  gl.bindTexture(gl.TEXTURE_2D, texture);

  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R32F,
    tile.side,
    tile.side,
    0,
    gl.RED,
    gl.FLOAT,
    tile.heights,
  );
}

/**
 * Draws one tile of `shading` (`outSize` px square) into the texture bound
 * as the framebuffer, from the elevation bound to unit 0.
 */
export function drawShading(
  gl: WebGL2RenderingContext,
  p: ShadingProgram,
  shading: Shading,
  coords: TileCoords,
  border: number,
  outSize: number,
): void {
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL, not a React hook
  gl.useProgram(p.program);

  gl.uniform1i(p.elevLocation, 0);

  gl.uniform1f(p.outSizeLocation, outSize);

  gl.bindBuffer(gl.UNIFORM_BUFFER, p.ubo);

  gl.bufferSubData(
    gl.UNIFORM_BUFFER,
    0,
    packShadingBlock(shading, coords.z, coords.y, border),
  );

  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, p.ubo);

  gl.viewport(0, 0, outSize, outSize);

  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
