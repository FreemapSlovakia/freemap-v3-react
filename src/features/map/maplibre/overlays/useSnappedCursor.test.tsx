import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useSnappedCursor } from './useSnappedCursor.js';

const handlers = new Map<string, (e?: unknown) => void>();

let zoom = 1;

const map = {
  on: (type: string, fn: (e?: unknown) => void) => handlers.set(type, fn),
  off: () => undefined,
  isMoving: () => false,
  unproject: ([x, y]: [number, number]) => ({ lng: x / zoom, lat: y / zoom }),
};

vi.mock('@vis.gl/react-maplibre', () => ({
  useMap: () => ({ current: { getMap: () => map } }),
}));

let snapping = true;

let overFeature = false;

vi.mock('@shared/hooks/useAppSelector.js', () => ({
  useAppSelector: () => snapping,
}));

vi.mock('@shared/mapUtils.js', () => ({ isEventOnMap: () => true }));

vi.mock('./overlayInteraction.js', () => ({
  hitsInteractiveOverlay: () => overFeature,
  // Something within reach only until zoomed in.
  snapAt: () => (zoom === 1 ? { lat: 5, lon: 5 } : undefined),
}));

let result: ReturnType<typeof useSnappedCursor>;

const rules = { skip: () => false };

function Cursor() {
  result = useSnappedCursor(true, rules);

  return null;
}

it('follows a zoom under a resting pointer, and Ctrl, which inverts the toggle', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  const root = createRoot(document.createElement('div'));

  act(() => root.render(<Cursor />));

  const move = (ctrlKey: boolean) =>
    act(() =>
      handlers.get('mousemove')!({
        point: { x: 8, y: 8 },
        originalEvent: { ctrlKey },
      }),
    );

  move(true);

  expect(result).toMatchObject({ at: { lat: 8, lon: 8 }, snapped: false });

  move(false);

  expect(result).toMatchObject({ at: { lat: 5, lon: 5 }, snapped: true });

  snapping = false;

  act(() => root.render(<Cursor />));

  move(false);

  expect(result).toMatchObject({ at: { lat: 8, lon: 8 }, snapped: false });

  const key = (type: string, ctrlKey: boolean) =>
    act(() => {
      window.dispatchEvent(new KeyboardEvent(type, { ctrlKey }));
    });

  // The click goes through the feature then.
  overFeature = true;

  key('keydown', true);

  expect(result).toMatchObject({
    at: { lat: 5, lon: 5 },
    snapped: true,
    taken: false,
  });

  key('keyup', false);

  expect(result.taken).toBe(true);

  expect(result).toMatchObject({ at: { lat: 8, lon: 8 }, snapped: false });

  overFeature = false;

  snapping = true;

  act(() => root.render(<Cursor />));

  move(false);

  zoom = 4;

  act(() => handlers.get('moveend')!());

  expect(result).toMatchObject({ at: { lat: 2, lon: 2 }, snapped: false });

  act(() => root.unmount());

  vi.unstubAllGlobals();
});
