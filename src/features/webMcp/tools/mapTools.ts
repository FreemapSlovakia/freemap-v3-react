import type { RootState } from '@app/store/store.js';
import { getMessages } from '@features/l10n/messagesStore.js';
import { mapEngine } from '@features/map/mapEngine.js';
import {
  mapFitBbox,
  mapPresetToggle,
  mapRefocus,
  mapSetLocalPrefs,
  mapToggleLayer,
} from '@features/map/model/actions.js';
import { presetIdOf } from '@features/map/model/mapPreset.js';
import { resolvedCustomLayersSelector } from '@features/map/model/selectors.js';
import {
  integratedLayerDefMapSelector,
  libraryIndexSelector,
  presetKindsSelector,
} from '@features/mapLibrary/model/selectors.js';
import { layerName } from '@shared/layerName.js';
import type { IntegratedLayerDef } from '@shared/mapDefinitions.js';
import {
  loadIntegratedLayerDef,
  mapIndex,
} from '@shared/mapLibrary/mapIndex.js';
import z from 'zod';
import { defineTool } from '../tool.js';

const LatSchema = z.number().min(-90).max(90).describe('WGS-84 latitude');

const LonSchema = z.number().min(-180).max(180).describe('WGS-84 longitude');

/**
 * Every layer code the map knows about, integrated and user-added alike; zooms
 * come from `loaded`, so only for library maps whose bodies are in it.
 */
function layerCatalog(
  state: RootState,
  loaded: Readonly<
    Record<string, IntegratedLayerDef>
  > = integratedLayerDefMapSelector(state),
) {
  const m = getMessages();

  return [
    ...libraryIndexSelector(state).map((def) => ({
      code: def.type,
      name: layerName(def, m) ?? def.type,
      kind: def.layer,
      minZoom: loaded[def.type]?.minZoom,
      premiumFromZoom: loaded[def.type]?.premiumFromZoom,
      countries: def.countries,
      experimental: def.experimental,
    })),
    ...resolvedCustomLayersSelector(state).map((def) => ({
      code: def.type,
      name: def.name ?? def.type,
      kind: def.layer,
      minZoom: def.minZoom,
      custom: true as const,
    })),
    // Offline maps are layers like any other, and `mapToggleLayer` resolves
    // base types from them too.
    ...state.map.cachedMaps.map((def) => ({
      code: def.type,
      name: def.name ?? def.type,
      kind: def.layer,
      cached: true as const,
    })),
  ];
}

// Leaflet, the map still offered beside MapLibre, neither turns, tilts nor
// draws in 3D.
function assertMaplibre(what: string) {
  if (mapEngine !== 'maplibre') {
    throw new Error(`This map can't ${what}.`);
  }
}

function assertLayerOfKind(
  state: RootState,
  code: string,
  kind: 'base' | 'overlay',
) {
  const layer = layerCatalog(state).find(
    (candidate) => candidate.code === code,
  );

  if (!layer) {
    throw new Error(
      `Unknown map layer "${code}". Call list-map-layers for the codes.`,
    );
  }

  // The map reducer decides base or overlay by the code itself, so a base code
  // named as an overlay would switch the base map instead.
  if (layer.kind !== kind) {
    const name = (of: string) => (of === 'base' ? 'a base map' : 'an overlay');

    throw new Error(
      `Map layer "${code}" is ${name(layer.kind)}, not ${name(kind)}.`,
    );
  }
}

export const mapTools = [
  defineTool({
    name: 'get-map-view',
    description:
      'Returns what the map currently shows: its centre, zoom, bearing and pitch, the 3D terrain and globe settings, visible bounding box, the layers that are on, and the shareable URL of this exact state.',
    input: z.object({}),
    execute(_args, { store }) {
      const { map } = store.getState();

      return {
        center: { lat: map.lat, lon: map.lon },
        zoom: map.zoom,
        bearing: map.bearing,
        pitch: map.pitch,
        terrain3d: {
          model: map.terrain3dModel,
          exaggeration: map.terrain3dExaggeration,
        },
        globe: map.globe,
        bounds: map.bounds && {
          west: map.bounds[0],
          south: map.bounds[1],
          east: map.bounds[2],
          north: map.bounds[3],
        },
        layers: map.layers,
        countries: map.countries,
        url: window.location.href,
      };
    },
  }),

  defineTool({
    name: 'set-map-view',
    description:
      'Moves the map. Give a centre, a zoom (0 = whole world, 19 = a building), a bearing (the direction at the top, 0 = north up), a pitch (0 = looking straight down; tilted, the terrain shows in 3D where set-map-3d has a model on), or any of them.',
    input: z.object({
      lat: LatSchema.optional(),
      lon: LonSchema.optional(),
      zoom: z.number().min(0).max(20).optional(),
      bearing: z
        .number()
        .min(0)
        .max(360)
        .optional()
        .describe('Degrees clockwise from north'),
      pitch: z.number().min(0).max(85).optional().describe('Degrees of tilt'),
    }),
    execute({ lat, lon, zoom, bearing, pitch }, { store }) {
      if (
        lat === undefined &&
        lon === undefined &&
        zoom === undefined &&
        bearing === undefined &&
        pitch === undefined
      ) {
        throw new Error('Give at least one of lat, lon, zoom, bearing, pitch.');
      }

      if ((lat === undefined) !== (lon === undefined)) {
        throw new Error('lat and lon go together.');
      }

      if (bearing || pitch) {
        assertMaplibre('turn or tilt');
      }

      store.dispatch(mapRefocus({ lat, lon, zoom, bearing, pitch }));

      const { map } = store.getState();

      return {
        center: { lat: map.lat, lon: map.lon },
        zoom: map.zoom,
        bearing: map.bearing,
        pitch: map.pitch,
      };
    },
  }),

  defineTool({
    name: 'set-map-3d',
    description:
      'Sets how the map is drawn in 3D: the model a tilted map stands on (none = flat, terrain = the ground, surface-over-terrain = forest and buildings where the surface model covers, Slovakia only, the ground elsewhere), how many times heights are drawn, and whether the world shows as a globe at low zooms. Tilt the map with set-map-view to see the terrain.',
    input: z.object({
      model: z.enum(['none', 'terrain', 'surface-over-terrain']).optional(),
      exaggeration: z
        .number()
        .min(0)
        .max(5)
        .optional()
        .describe('1 = true heights'),
      globe: z.boolean().optional(),
    }),
    execute({ model, exaggeration, globe }, { store }) {
      if (
        model === undefined &&
        exaggeration === undefined &&
        globe === undefined
      ) {
        throw new Error('Give at least one of model, exaggeration, globe.');
      }

      assertMaplibre('draw in 3D');

      store.dispatch(
        mapSetLocalPrefs({
          terrain3dModel:
            model === undefined
              ? undefined
              : ({
                  none: 'none',
                  terrain: 'dtm',
                  'surface-over-terrain': 'dsm-dtm',
                }[model] as 'none' | 'dtm' | 'dsm-dtm'),
          terrain3dExaggeration: exaggeration,
          globe,
        }),
      );

      const { map } = store.getState();

      return {
        model: {
          none: 'none',
          dtm: 'terrain',
          'dsm-dtm': 'surface-over-terrain',
        }[map.terrain3dModel],
        exaggeration: map.terrain3dExaggeration,
        globe: map.globe,
      };
    },
  }),

  defineTool({
    name: 'fit-map-to-area',
    description:
      'Zooms the map so that the given bounding box fits the screen — the way to show a whole region, town or route extent.',
    input: z.object({
      west: LonSchema,
      south: LatSchema,
      east: LonSchema,
      north: LatSchema,
    }),
    execute({ west, south, east, north }, { store }) {
      store.dispatch(mapFitBbox({ bbox: [west, south, east, north] }));
    },
  }),

  defineTool({
    name: 'list-map-layers',
    description:
      'Lists the map layers this app offers, with the one-letter code each is switched on by. A "base" layer is the map itself (only one at a time); an "overlay" is drawn on top of it (any number). premiumFromZoom marks a layer that needs a paid account past that zoom.',
    input: z.object({}),
    async execute(_args, { store }) {
      // A map that fails to load is still listed, only without its zooms.
      const defs = await Promise.all(
        mapIndex.map(({ type }) =>
          loadIntegratedLayerDef(type).catch(() => undefined),
        ),
      );

      const state = store.getState();

      return layerCatalog(state, {
        ...integratedLayerDefMapSelector(state),
        ...Object.fromEntries(
          defs.flatMap((def) => (def ? [[def.type, def]] : [])),
        ),
      });
    },
  }),

  defineTool({
    name: 'set-map-layers',
    description:
      'Switches map layers on and off by their code (see list-map-layers). Naming overlays replaces the set that is on; leaving them out keeps it.',
    input: z.object({
      base: z.string().optional().describe('Code of the base map to show.'),
      overlays: z
        .array(z.string())
        .optional()
        .describe('Codes of the overlays to leave on; [] takes them all off.'),
    }),
    execute({ base, overlays }, { store }) {
      const state = store.getState();

      // Everything is checked before anything is switched, so a bad overlay
      // code doesn't leave the base map already changed behind a thrown error.
      if (base !== undefined) {
        assertLayerOfKind(state, base, 'base');
      }

      for (const code of overlays ?? []) {
        assertLayerOfKind(state, code, 'overlay');
      }

      if (base !== undefined) {
        store.dispatch(mapToggleLayer({ type: base, enable: true }));
      }

      if (overlays) {
        const wanted = new Set(overlays);

        const isOverlay = new Set(
          layerCatalog(state)
            .filter((layer) => layer.kind === 'overlay')
            .map((layer) => layer.code),
        );

        const presetKinds = presetKindsSelector(state);

        for (const code of store.getState().map.layers) {
          const presetId = presetIdOf(code);

          if (presetId !== undefined) {
            if (presetKinds[presetId] === 'overlay') {
              store.dispatch(mapPresetToggle({ id: presetId, enable: false }));
            }
          } else if (isOverlay.has(code) && !wanted.has(code)) {
            store.dispatch(mapToggleLayer({ type: code, enable: false }));
          }
        }

        for (const code of overlays) {
          store.dispatch(mapToggleLayer({ type: code, enable: true }));
        }
      }

      return { layers: store.getState().map.layers };
    },
  }),
];
