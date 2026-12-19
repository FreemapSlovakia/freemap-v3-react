import type { StyleSpecification } from 'maplibre-gl';
import { slotLayers } from './slots.js';

/** What an overlay's sources and layers are named by, the slots aside. */
export const OVERLAY_PREFIX = 'fm-';

const slotIds = new Set(slotLayers.map((layer) => layer.id));

const isOverlay = (id: string) =>
  id.startsWith(OVERLAY_PREFIX) && !slotIds.has(id);

/**
 * `transformStyle` for a new style of the maps: the overlays the old one holds,
 * added at runtime by their components, carried over under the same slots.
 * Without it the diff removes them as missing, and they blink back.
 */
export function keepOverlays(
  previous: StyleSpecification | undefined,
  next: StyleSpecification,
): StyleSpecification {
  if (!previous) {
    return next;
  }

  const sources = { ...next.sources };

  for (const [id, source] of Object.entries(previous.sources)) {
    if (isOverlay(id) && !(id in sources)) {
      sources[id] = source;
    }
  }

  const layers = [...next.layers];

  const nextIds = new Set(layers.map((layer) => layer.id));

  // Each in the order it had, right under the slot that followed it.
  for (const [index, layer] of previous.layers.entries()) {
    if (!isOverlay(layer.id) || nextIds.has(layer.id)) {
      continue;
    }

    const slot = previous.layers
      .slice(index + 1)
      .find((other) => slotIds.has(other.id))?.id;

    const at = layers.findIndex((other) => other.id === slot);

    layers.splice(at < 0 ? layers.length : at, 0, layer);
  }

  return { ...next, sources, layers };
}
