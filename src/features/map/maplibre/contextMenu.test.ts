import type { MapMouseEvent, Map as RawMap } from 'maplibre-gl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapContextMenuEvent, MapFeature } from '../mapController.js';
import { onMapContextMenu } from './contextMenu.js';

let feature: MapFeature | undefined;

vi.mock('./overlays/overlayInteraction.js', () => ({
  pointerFeatureAt: () => feature,
  hitsInteractiveOverlay: () => false,
}));

/** What a right click at pixel 50, 50 on `lng` answers with. */
function rightClick(lng: number, ctrlKey = false) {
  const handlers = new Map<string, (e: unknown) => void>();

  const map = {
    on: (type: string, fn: (e: unknown) => void) => handlers.set(type, fn),
    off: () => undefined,
    project: ({ lat, lon }: { lat: number; lon: number }) => ({
      x: lon,
      y: lat,
    }),
  } as unknown as RawMap;

  let result: MapContextMenuEvent | undefined;

  onMapContextMenu(map, (e) => {
    result = e;
  });

  handlers.get('contextmenu')!({
    point: { x: 50, y: 50 },
    lngLat: { lat: 1, lng },
    originalEvent: new MouseEvent('contextmenu', { ctrlKey }),
  } as unknown as MapMouseEvent);

  return result!;
}

describe('the place of the context menu', () => {
  beforeEach(() => {
    feature = undefined;
  });

  it('is the clicked one, inside an area too', () => {
    feature = { source: 's', id: '0' };

    expect(rightClick(2)).toMatchObject({
      point: { x: 50, y: 50 },
      at: { lat: 1, lon: 2 },
    });
  });

  it('is the clicked one with Ctrl, even on a marker', () => {
    feature = { source: 's', id: '0', at: { lat: 1.5, lon: 2.5 } };

    const event = rightClick(2, true);

    expect(event).toMatchObject({ at: { lat: 1, lon: 2 } });

    expect(event.feature).toBeUndefined();
  });

  it('is the feature’s own, on the world copy clicked', () => {
    feature = { source: 's', id: '0', at: { lat: 1.5, lon: 2.5 } };

    expect(rightClick(362)).toMatchObject({
      point: { x: 362.5, y: 1.5 },
      at: { lat: 1.5, lon: 2.5 },
      unwrapped: { lat: 1.5, lon: 362.5 },
      feature: { clicked: { lat: 1, lon: 362 } },
    });
  });
});
