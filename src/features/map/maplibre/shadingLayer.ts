import {
  elevationBorder,
  type Shading,
} from '@features/parameterizedShading/model/Shading.js';
import {
  createElevationTexture,
  createImageProgram,
  createImageTexture,
  createShadingProgram,
  drawImage,
  drawShading,
  type ShadingProgram,
  type TileCoords,
  uploadElevation,
} from '@features/parameterizedShading/renderer/shadingRenderer.js';
import {
  currentBrowserShading,
  type DrawnTile,
  drawnTile,
  type ElevationEntry,
  forgetBrowserShading,
} from '@features/parameterizedShading/renderer/shadingStore.js';
import { markShadingUnsupported } from '@features/parameterizedShading/renderer/shadingSupport.js';
import type { ElevationTile } from '@shared/elevationTile.js';
import { lruSet, lruTrim } from '@shared/lru.js';
import type { CustomLayerInterface, Map as RawMap, Tile } from 'maplibre-gl';
import { lockedMarks } from './lockedTile.js';

type Due = {
  texture: NonNullable<Tile['texture']>;
  entry: ElevationEntry;
  coords: TileCoords;
};

// Elevation textures kept on the GPU beyond those a frame draws, by the
// decoded tile they hold.
const ELEVATION_TEXTURES = 64;

/** The side of the blank tiles shaded, which the marks are drawn for. */
const TILE_PX = 256;

type Gl = {
  gl: WebGL2RenderingContext;
  program: ShadingProgram;
  fbo: WebGLFramebuffer;
  vao: WebGLVertexArrayObject;
  elevation: Map<ElevationTile, WebGLTexture>;
  imageProgram: WebGLProgram;
  marks?: { text: string; texture: WebGLTexture };
};

/**
 * Shades an in-browser shading source's tiles in place, in the map's own
 * context: the protocol answers each blank, and this shades it before it shows
 * and again on every edit. It reaches MapLibre internals (`style.tileManagers`,
 * `tile.texture`), typed by MapLibre's own declarations, so an upgrade changing
 * them fails `tsc`. It draws nothing itself; it sits right after the source's
 * raster layer, so a new `terrainTileRevision` redraws the terrain tiles that
 * drape it.
 */
class ShadingLayer implements CustomLayerInterface {
  readonly type = 'custom';

  readonly renderingMode = '2d';

  terrainTileRevision = 0;

  private map: RawMap | undefined;

  private glState: Gl | undefined;

  // Each tile's texture as shaded, with the shading and the load it came from:
  // weakly, as MapLibre may keep far more tiles than their elevation could fit.
  private shaded = new WeakMap<
    Tile,
    {
      texture: Due['texture'];
      ref: WeakRef<DrawnTile> | undefined;
      shading: Shading;
    }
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
        imageProgram: createImageProgram(gl),
      };
    } catch (err) {
      console.error(err);

      // A lost context is rebuilt with the style, this layer re-added.
      // TODO: unless MapLibre lost it with no style; the tiles then stay blank.
      if (!gl.isContextLost()) {
        markShadingUnsupported();
      }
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
      s.gl.deleteProgram(s.imageProgram);

      if (s.marks) {
        s.gl.deleteTexture(s.marks.texture);
      }
    }

    this.glState = undefined;

    this.map = undefined;
  }

  render(): void {}

  renderToTerrainTile(): void {}

  prerender(): void {
    const { map } = this;

    const shading = currentBrowserShading(this.sourceId);

    if (!map || !shading || !this.glState) {
      return;
    }

    // Every tile, not only those drawn: one loaded for later shows shaded.
    const tiles =
      map.style?.tileManagers[this.sourceId]?._inViewTiles.getAllTiles() ?? [];

    const due: Due[] = [];

    const reload: TileCoords[] = [];

    let redrape = false;

    for (const tile of tiles) {
      const { texture } = tile;

      if (!texture) {
        continue;
      }

      const coords = tile.tileID.canonical;

      // Read every frame, which keeps the tiles in view in the store.
      const stored = drawnTile(this.sourceId, coords);

      // MapLibre gives every load a texture of its own, a new one blank.
      const last = this.shaded.get(tile);

      const held = last?.texture === texture ? last : undefined;

      if (held?.shading === shading) {
        continue;
      }

      // A reload 3D terrain may have draped already, under the same key, so
      // its cached terrain tile would keep the old image even if not shaded.
      redrape ||= last !== undefined && !held;

      // The elevation behind the texture: a new load's from the store; an
      // older one's as linked, the store maybe holding a later load's by now.
      const entry = held ? (held.ref?.deref() ?? stored) : stored;

      this.shaded.set(tile, {
        texture,
        ref: entry && new WeakRef(entry),
        shading,
      });

      if (!entry) {
        reload.push(coords);

        continue;
      }

      // A failed tile: nothing to shade.
      if (!entry.tile) {
        continue;
      }

      // Shaded from what's at hand even if its border is narrower than the
      // shading asks, then loaded anew: not left blank meanwhile.
      due.push({ texture, entry, coords });

      if (elevationBorder(shading, coords.z, coords.y) > entry.border) {
        reload.push(coords);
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

    for (const { texture, entry, coords } of due) {
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture.texture,
        0,
      );

      this.bindElevation(s, entry.tile);

      drawShading(
        gl,
        s.program,
        shading,
        coords,
        entry.tile.border,
        texture.size[0],
      );

      if (entry.text !== undefined && texture.size[0] === TILE_PX) {
        this.bindMarks(s, entry.text);

        drawImage(gl, s.imageProgram);
      }

      if (texture.useMipmap) {
        gl.bindTexture(gl.TEXTURE_2D, texture.texture);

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

  private bindMarks(s: Gl, text: string) {
    const { gl } = s;

    const last = s.marks;

    // The same for every tile of the layer, until the language changes.
    if (last?.text === text) {
      gl.activeTexture(gl.TEXTURE0);

      gl.bindTexture(gl.TEXTURE_2D, last.texture);

      return;
    }

    if (last) {
      gl.deleteTexture(last.texture);
    }

    s.marks = {
      text,
      texture: createImageTexture(gl, lockedMarks(text, TILE_PX)),
    };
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
 * layer, and none for any other; a style rebuilt after a lost context gets
 * them anew through its `styledata`.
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
