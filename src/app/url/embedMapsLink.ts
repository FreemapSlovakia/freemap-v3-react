import {
  type MapPreset,
  presetIdOf,
  presetItem,
} from '@features/map/model/mapPreset.js';

/** The maps the items stand for, a preset by its own. */
export const flattenPresets = (
  items: readonly string[],
  presetById: Readonly<Record<string, MapPreset>>,
): string[] =>
  items.flatMap((item) => {
    const id = presetIdOf(item);

    return id === undefined
      ? [item]
      : (presetById[id]?.layers.map((layer) => layer.type) ?? []);
  });

/**
 * The custom maps a link carries for these maps: theirs, and the servers their
 * named maps are built on.
 */
export function carriedCustomLayers<
  T extends { type: string; source?: string },
>(customLayers: readonly T[], types: readonly string[]): T[] {
  const sources = new Set(
    customLayers.flatMap((def) =>
      types.includes(def.type) && def.source ? [def.source] : [],
    ),
  );

  return customLayers.filter(
    ({ type }) => types.includes(type) || sources.has(type),
  );
}

/**
 * `embed-maps=` as a link writes it: its presets numbered as `layers=` numbers
 * its own, after them, so one on the map keeps its number; `presets` are the
 * copies the link must carry for those not on the map.
 */
export function linkEmbedMaps(
  embedMaps: readonly string[],
  layers: readonly string[],
  find: (id: string) => MapPreset | undefined,
): { items: string[]; presets: MapPreset[] } {
  const numbers = new Map<string, string>();

  const presets: MapPreset[] = [];

  for (const item of [...layers, ...embedMaps]) {
    const id = presetIdOf(item);

    const preset = id === undefined ? undefined : find(id);

    if (!preset || numbers.has(item)) {
      continue;
    }

    const n = String(numbers.size + 1);

    numbers.set(item, presetItem(n));

    if (!layers.includes(item)) {
      presets.push({ ...preset, id: n });
    }
  }

  return {
    items: embedMaps.flatMap((item) => {
      if (presetIdOf(item) === undefined) {
        return [item];
      }

      const numbered = numbers.get(item);

      return numbered ? [numbered] : [];
    }),
    presets,
  };
}
