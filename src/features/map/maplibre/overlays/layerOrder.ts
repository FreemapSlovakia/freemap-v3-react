import { useMap } from '@vis.gl/react-maplibre';
import type { Map as RawMap } from 'maplibre-gl';
import { useEffect } from 'react';
import { slotLayers } from './slots.js';

const slotIds = new Set(slotLayers.map(({ id }) => id));

/** Puts those of the layers on the map in the given order, under the slot. */
export function orderLayers(
  map: Pick<RawMap, 'getLayersOrder' | 'moveLayer'>,
  ids: readonly string[],
  slot: string,
): void {
  const wanted = new Set(ids);

  const order = map.getLayersOrder();

  const present = order.filter((id) => wanted.has(id));

  const onMap = new Set(present);

  const ordered = ids.filter((id) => onMap.has(id));

  // A mark may come from another feature's line, so from under another slot.
  const elsewhere =
    present[0] !== undefined &&
    order
      .slice(order.indexOf(present[0]), order.indexOf(slot))
      .some((id) => slotIds.has(id));

  // Moving fires `styledata` again, so only where something is out of place.
  if (elsewhere || ordered.some((id, i) => id !== present[i])) {
    for (const id of ordered) {
      map.moveLayer(id, slot);
    }
  }
}

/**
 * Keeps layers of one slot in this order, bottom first. Their sources load
 * each at its own time, and some layers come later (a mark on a line, drawn by
 * another component), so the order they are added in can't be relied on.
 */
export function useLayerOrder(ids: readonly string[], slot: string): void {
  const map = useMap().current?.getMap();

  const key = ids.join('\n');

  useEffect(() => {
    if (!map || !key) {
      return;
    }

    const order = () => {
      if (map.getLayer(slot)) {
        orderLayers(map, key.split('\n'), slot);
      }
    };

    order();

    map.on('styledata', order);

    return () => {
      map.off('styledata', order);
    };
  }, [map, key, slot]);
}
