import { brightnessRange } from '@features/map/brightness.js';
import { SHADING_VERTEX_SHADER } from '@features/parameterizedShading/renderer/shadingShader.js';
import type { CustomLayerInterface, Map as RawMap } from 'maplibre-gl';
import { OVERLAY_PREFIX } from './overlays/keepOverlays.js';

const ID = 'brightness';

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;
uniform float u_black;
out vec4 color;
void main() {
  color = vec4(vec3(u_black), 1.0);
}
`;

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();

  for (const [type, source] of [
    [gl.VERTEX_SHADER, SHADING_VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type)!;

    gl.shaderSource(shader, source);

    gl.compileShader(shader);

    gl.attachShader(program, shader);

    gl.deleteShader(shader);
  }

  gl.linkProgram(program);

  return program;
}

/**
 * Darkens or lightens whatever the maps have drawn, raster or vector, over the
 * whole screen. Not a `background` layer, which 3D terrain takes into its own
 * textures, under the buildings and labels.
 *
 * TODO the haze of a steep tilt keeps its brightness while a line or area is
 * shown, as MapLibre draws it after the last of those.
 */
class BrightnessLayer implements CustomLayerInterface {
  readonly id = ID;

  readonly type = 'custom';

  // Or MapLibre draws the opaque fills over this layer before it.
  readonly renderingMode = '3d';

  step = 0;

  private glState:
    | {
        program: WebGLProgram;
        black: WebGLUniformLocation | null;
        vao: WebGLVertexArrayObject;
      }
    | undefined;

  onAdd(_map: RawMap, gl: WebGL2RenderingContext): void {
    const program = createProgram(gl);

    this.glState = {
      program,
      black: gl.getUniformLocation(program, 'u_black'),
      vao: gl.createVertexArray(),
    };
  }

  onRemove(_map: RawMap, gl: WebGL2RenderingContext): void {
    if (this.glState) {
      gl.deleteProgram(this.glState.program);

      gl.deleteVertexArray(this.glState.vao);
    }

    this.glState = undefined;
  }

  render(gl: WebGL2RenderingContext): void {
    if (!this.glState) {
      return;
    }

    const { program, black, vao } = this.glState;

    const [min, max] = brightnessRange(this.step);

    // MapLibre restores its own state after `render` (`context.setDirty`).
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL, not a React hook
    gl.useProgram(program);

    gl.bindVertexArray(vao);

    gl.uniform1f(black, min);

    gl.disable(gl.DEPTH_TEST);

    gl.disable(gl.STENCIL_TEST);

    gl.disable(gl.CULL_FACE);

    gl.enable(gl.BLEND);

    gl.blendEquation(gl.FUNC_ADD);

    // x → min + (max − min)·x, premultiplied; the alpha stays, so the map
    // background behind the canvas does too.
    gl.blendColor(0, 0, 0, max - min);

    gl.blendFuncSeparate(gl.DST_ALPHA, gl.CONSTANT_ALPHA, gl.ZERO, gl.ONE);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

const brightnessLayers = new WeakMap<RawMap, BrightnessLayer>();

/**
 * Keeps the layer over the maps and under the features above them at a
 * brightness step, and none at 0. To be called on each `styledata`, as a new
 * style reorders or drops it.
 */
export function syncBrightnessLayer(map: RawMap, step: number): void {
  // A style not parsed yet throws, and its `styledata` syncs again.
  try {
    sync(map, step);
  } catch {}
}

function sync(map: RawMap, step: number) {
  const present = map.getLayer(ID) !== undefined;

  if (!step) {
    if (present) {
      map.removeLayer(ID);
    }

    return;
  }

  const order = map.getLayersOrder().filter((id) => id !== ID);

  // What follows the topmost map: a line under a map is dimmed with it.
  const before =
    order[order.findLastIndex((id) => !id.startsWith(OVERLAY_PREFIX)) + 1];

  let layer = brightnessLayers.get(map);

  if (!present || !layer) {
    layer = new BrightnessLayer();

    layer.step = step;

    brightnessLayers.set(map, layer);

    map.addLayer(layer, before);

    return;
  }

  const all = map.getLayersOrder();

  if (all[all.indexOf(ID) + 1] !== before) {
    map.moveLayer(ID, before);
  }

  if (layer.step !== step) {
    layer.step = step;

    map.triggerRepaint();
  }
}
