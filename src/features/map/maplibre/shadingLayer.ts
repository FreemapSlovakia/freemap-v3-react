import {
  elevationBorder,
  type Shading,
} from '@features/parameterizedShading/model/Shading.js';
import {
  createElevationTexture,
  createShadingProgram,
  drawShading,
  type ShadingProgram,
  type TileCoords,
  uploadElevation,
} from '@features/parameterizedShading/renderer/shadingRenderer.js';
import {
  currentBrowserShading,
  type DrawnTile,
  drawnTile,
  forgetBrowserShading,
  type ShadedTile,
} from '@features/parameterizedShading/renderer/shadingStore.js';
import type { ElevationTile } from '@shared/elevationTile.js';
import { lruSet, lruTrim } from '@shared/lru.js';
import type { CustomLayerInterface, Map as RawMap } from 'maplibre-gl';

// MapLibre internals: a source's tiles and their textures. Nothing public
// reaches them; if they change shape, edits fall back to reloading the tiles.
type TileTexture = {
  texture: WebGLTexture;
  size: [number, number];
  useMipmap: boolean;
};

type InternalTile = { texture?: TileTexture };

type InternalTileManager = {
  getVisibleCoordinates(): { canonical: TileCoords }[];
  getTile(id: { canonical: TileCoords }): InternalTile | undefined;
};

function tileManager(
  map: RawMap,
  sourceId: string,
): InternalTileManager | undefined {
  const manager = (
    map as unknown as {
      style?: { tileManagers?: Record<string, InternalTileManager> };
    }
  ).style?.tileManagers?.[sourceId];

  return typeof manager?.getVisibleCoordinates === 'function' &&
    typeof manager.getTile === 'function'
    ? manager
    : undefined;
}

type Due = { tile: InternalTile; entry: ShadedTile; coords: TileCoords };

// Elevation textures kept on the GPU beyond those a frame draws, by the
// decoded tile they hold.
const ELEVATION_TEXTURES = 64;

type Gl = {
  gl: WebGL2RenderingContext;
  program: ShadingProgram;
  fbo: WebGLFramebuffer;
  vao: WebGLVertexArrayObject;
  elevation: Map<ElevationTile, WebGLTexture>;
};

/**
 * Shades an in-browser shading source's tiles again in place, in the map's own
 * context, as its shading is edited: one frame redraws every tile in view. It
 * draws nothing itself; it sits right after the source's raster layer, so a new
 * `terrainTileRevision` redraws the terrain tiles that drape it.
 */
class ShadingLayer implements CustomLayerInterface {
  readonly type = 'custom';

  readonly renderingMode = '2d';

  terrainTileRevision = 0;

  private map: RawMap | undefined;

  private glState: Gl | undefined;

  // The shading each tile's texture holds, and the drawing it came from: weakly,
  // as MapLibre may keep far more tiles than their elevation could fit in memory.
  private shaded = new WeakMap<
    InternalTile,
    { ref: WeakRef<DrawnTile> | undefined; shading: Shading }
  >();

  constructor(
    readonly id: string,
    readonly sourceId: string,
  ) {}

  onAdd(map: RawMap, gl: WebGL2RenderingContext): void {
    this.map = map;

    try {
      this.glState = {
        gl,
        program: createShadingProgram(gl),
        fbo: gl.createFramebuffer(),
        vao: gl.createVertexArray(),
        elevation: new Map(),
      };
    } catch (err) {
      // Edits then reload the tiles instead.
      console.error(err);
    }
  }

  onRemove(): void {
    const s = this.glState;

    if (s) {
      for (const texture of s.elevation.values()) {
        s.gl.deleteTexture(texture);
      }

      s.gl.deleteBuffer(s.program.ubo);
      s.gl.deleteFramebuffer(s.fbo);
      s.gl.deleteVertexArray(s.vao);
      s.gl.deleteProgram(s.program.program);
    }

    this.glState = undefined;

    this.map = undefined;
  }

  render(): void {}

  renderToTerrainTile(): void {}

  prerender(): void {
    const { map } = this;

    const shading = currentBrowserShading(this.sourceId);

    if (!map || !shading) {
      return;
    }

    const manager = tileManager(map, this.sourceId);

    const due: Due[] = [];

    const reload: TileCoords[] = [];

    let redrape = false;

    for (const id of manager?.getVisibleCoordinates() ?? []) {
      const tile = manager?.getTile(id);

      if (!tile?.texture) {
        continue;
      }

      const coords = id.canonical;

      const last = this.shaded.get(tile);

      const lastEntry = last?.ref?.deref();

      // The drawing behind the texture: a new one from the store, else the one
      // linked to the tile while not yet reclaimed, so a tile back in view is
      // shaded again before it shows rather than reloaded.
      const entry = drawnTile(this.sourceId, coords) ?? lastEntry;

      // A new drawing holds the shading it was drawn with.
      const holds = last && lastEntry === entry ? last.shading : entry?.shading;

      const remember = () =>
        this.shaded.set(tile, {
          ref: entry && new WeakRef(entry),
          shading,
        });

      if (holds === shading) {
        if (lastEntry !== entry) {
          remember();

          // A reload landed in a tile 3D terrain has draped already, under the
          // same key, so its cached terrain tile would keep the old image.
          redrape ||= last !== undefined;
        }

        continue;
      }

      remember();

      // A placeholder: nothing to shade.
      if (entry && !entry.tile) {
        continue;
      }

      // No elevation at hand, or a border narrower than the new shading asks
      // (than the one fetched asked, as the server may cap it): drawn anew.
      if (
        !entry?.tile ||
        !this.glState ||
        elevationBorder(shading, coords.z, coords.y) >
          elevationBorder(entry.shading, coords.z, coords.y)
      ) {
        reload.push(coords);
      } else {
        due.push({ tile, entry, coords });
      }
    }

    if (due.length) {
      this.draw(due, shading);
    }

    if (due.length || redrape) {
      this.terrainTileRevision++;

      map.triggerRepaint();
    }

    if (reload.length) {
      // Out of the frame being drawn.
      setTimeout(() => {
        // The source may be gone by now.
        if (this.map === map && map.getSource(this.sourceId)) {
          map.refreshTiles(this.sourceId, reload);
        }
      });
    }
  }

  private draw(due: Due[], shading: Shading) {
    const s = this.glState;

    if (!s) {
      return;
    }

    const { gl } = s;

    // MapLibre restores its own state after `prerender` (`context.setDirty`).
    gl.bindVertexArray(s.vao);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);

    for (const { tile, entry, coords } of due) {
      const target = tile.texture;

      if (!target) {
        continue;
      }

      const [size] = target.size;

      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        target.texture,
        0,
      );

      this.bindElevation(s, entry.tile);

      drawShading(
        gl,
        s.program,
        shading,
        coords,
        entry.tile.border,
        size,
        false,
      );

      if (target.useMipmap) {
        gl.bindTexture(gl.TEXTURE_2D, target.texture);

        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }

    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      null,
      0,
    );

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // Trimmed after the frame, never under it: a view of more tiles than the
    // limit would otherwise upload every one again on each edit.
    lruTrim(s.elevation, Math.max(ELEVATION_TEXTURES, due.length), (texture) =>
      gl.deleteTexture(texture),
    );
  }

  private bindElevation({ gl, elevation }: Gl, tile: ElevationTile) {
    let texture = elevation.get(tile);

    if (texture) {
      gl.activeTexture(gl.TEXTURE0);

      gl.bindTexture(gl.TEXTURE_2D, texture);
    } else {
      texture = createElevationTexture(gl);

      uploadElevation(gl, texture, tile);
    }

    lruSet(elevation, tile, texture);
  }
}

const SUFFIX = '/shade';

/**
 * Keeps a `ShadingLayer` right after each in-browser shading source's raster
 * layer, and none for any other.
 */
export function syncShadingLayers(map: RawMap, sourceIds: string[]): void {
  // Not gated on `isStyleLoaded`, false while any tile loads; a style not
  // parsed yet throws, and its `styledata` syncs again.
  try {
    sync(map, sourceIds);
  } catch {}
}

function sync(map: RawMap, sourceIds: string[]) {
  const wanted = new Set(sourceIds);

  // MapLibre calls `onRemove` as it removes a layer.
  for (const id of map.getLayersOrder()) {
    const sourceId = id.endsWith(SUFFIX) ? id.slice(0, -SUFFIX.length) : null;

    if (sourceId !== null && !wanted.has(sourceId)) {
      map.removeLayer(id);

      forgetBrowserShading(sourceId);
    }
  }

  for (const sourceId of sourceIds) {
    const order = map.getLayersOrder();

    const at = order.indexOf(sourceId);

    if (at < 0) {
      continue;
    }

    const id = sourceId + SUFFIX;

    // Before what follows the raster layer; last if nothing does.
    const before = order[at + 1];

    if (before === id) {
      continue;
    }

    if (map.getLayer(id)) {
      map.moveLayer(id, before);
    } else {
      map.addLayer(new ShadingLayer(id, sourceId), before);
    }
  }
}
