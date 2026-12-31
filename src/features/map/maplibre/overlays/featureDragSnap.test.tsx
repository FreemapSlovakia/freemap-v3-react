import { snappingSelector } from '@app/store/selectors.js';
import type { LatLon } from '@shared/types/common.js';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useFeatureDrag } from './featureDrag.js';

let snapping = true;

const handlers = new Map<string, (e: unknown) => void>();

const map = {
  on: (type: string, a: unknown, b?: unknown) =>
    handlers.set(type, (b ?? a) as (e: unknown) => void),
  off: () => undefined,
  project: ([x, y]: [number, number]) => ({ x, y }),
  unproject: ([x, y]: [number, number]) => ({ lng: x, lat: y }),
};

vi.mock('@vis.gl/react-maplibre', () => ({
  useMap: () => ({ current: { getMap: () => map } }),
}));

vi.mock('@shared/hooks/useAppSelector.js', () => ({
  useAppSelector: (selector: unknown) =>
    selector === snappingSelector && snapping,
}));

vi.mock('./overlayInteraction.js', () => ({
  featuresAt: () => [],
  // A vertex at 50, 50 of the feature `other`, and one of the dragged itself.
  snapAt: (
    _map: unknown,
    { x }: { x: number },
    skip: (feature: { source: string; id: string }) => boolean,
  ) =>
    x > 45 && !skip({ source: 's', id: 'other' })
      ? { lat: 50, lon: 50 }
      : x < 25 && !skip({ source: 's', id: 'own' })
        ? { lat: 20, lon: 20 }
        : undefined,
}));

const drops: LatLon[] = [];

let canSnap = true;

function Dragged() {
  useFeatureDrag({
    layers: ['l'],
    enabled: true,
    skipSnap: (id, feature) => feature.id === id,
    canSnapTo: () => canSnap,
    onMove: () => undefined,
    onDrop: (_, at) => drops.push(at),
  });

  return null;
}

it('drops where it snapped, but not to its own shape, nor with Ctrl or toggled off, but with both', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  const root = createRoot(document.createElement('div'));

  act(() => root.render(<Dragged />));

  const event = (x: number, ctrlKey = false) => ({
    point: { x, y: x },
    originalEvent: { target: {}, ctrlKey, button: 0 },
    features: [
      {
        properties: { id: 'own' },
        geometry: { type: 'Point', coordinates: [10, 10] },
      },
    ],
    preventDefault: () => undefined,
  });

  const drag = (x: number, ctrlKey?: boolean) => {
    handlers.get('mousedown')!(event(10));

    handlers.get('mousemove')!(event(x, ctrlKey));

    handlers.get('mouseup')!(event(x));
  };

  drag(47);

  drag(47, true);

  drag(22);

  canSnap = false;

  drag(48);

  canSnap = true;

  snapping = false;

  act(() => root.render(<Dragged />));

  drag(49);

  drag(49, true);

  act(() => root.unmount());

  vi.unstubAllGlobals();

  expect(drops).toEqual([
    { lat: 50, lon: 50 },
    { lat: 47, lon: 47 },
    { lat: 22, lon: 22 },
    { lat: 48, lon: 48 },
    { lat: 49, lon: 49 },
    { lat: 50, lon: 50 },
  ]);
});
