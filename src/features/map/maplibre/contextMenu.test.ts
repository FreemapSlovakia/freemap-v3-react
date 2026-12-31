import type { MapMouseEvent, Map as RawMap } from 'maplibre-gl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapContextMenuEvent, MapFeature } from '../mapController.js';
import { onMapContextMenu } from './contextMenu.js';
import { setPendingDrag } from './overlays/dragState.js';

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

    return true;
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

describe('a long press that a drag took', () => {
  const handlers = new Map<string, (e: unknown) => void>();

  const map = {
    on: (type: string, fn: (e: unknown) => void) => handlers.set(type, fn),
    off: () => undefined,
  } as unknown as RawMap;

  const opened = vi.fn(() => true);

  const callOff = vi.fn(() => setPendingDrag(undefined));

  const touch = {
    point: { x: 50, y: 50 },
    lngLat: { lat: 1, lng: 2 },
    defaultPrevented: true,
    originalEvent: { touches: [{}], target: {} },
  };

  const native = {
    ...touch,
    originalEvent: new MouseEvent('contextmenu'),
  };

  beforeEach(() => {
    vi.useFakeTimers();

    feature = undefined;

    opened.mockClear();

    callOff.mockClear();

    onMapContextMenu(map, opened);
  });

  afterEach(() => {
    setPendingDrag(undefined);

    vi.useRealTimers();
  });

  it('opens the menu while the finger has not moved, calling the drag off', () => {
    setPendingDrag(callOff);

    handlers.get('touchstart')!(touch);

    vi.advanceTimersByTime(700);

    expect(callOff).toHaveBeenCalledOnce();

    expect(opened).toHaveBeenCalledOnce();

    // The browser's own, after ours.
    handlers.get('contextmenu')!(native);

    expect(opened).toHaveBeenCalledOnce();
  });

  it('opens it on Android’s own event, once', () => {
    setPendingDrag(callOff);

    handlers.get('touchstart')!(touch);

    handlers.get('contextmenu')!(native);

    vi.advanceTimersByTime(700);

    expect(callOff).toHaveBeenCalledOnce();

    expect(opened).toHaveBeenCalledOnce();
  });

  it('keeps the drag where no menu opens, as in a map mode', () => {
    opened.mockReturnValueOnce(false);

    setPendingDrag(callOff);

    handlers.get('touchstart')!(touch);

    vi.advanceTimersByTime(700);

    expect(opened).toHaveBeenCalledOnce();

    expect(callOff).not.toHaveBeenCalled();
  });

  it('leaves a drag under way alone', () => {
    handlers.get('touchstart')!(touch);

    vi.advanceTimersByTime(700);

    handlers.get('contextmenu')!(native);

    expect(opened).not.toHaveBeenCalled();
  });
});
