import { describe, expect, it, vi } from 'vitest';
import { orderLayers } from './layerOrder.js';
import { bandSlot } from './slots.js';

const fakeMap = (layers: string[]) => ({
  getLayersOrder: () => [...layers],
  moveLayer: vi.fn((id: string, beforeId?: string) => {
    layers.splice(layers.indexOf(id), 1);

    layers.splice(layers.indexOf(beforeId!), 0, id);
  }),
});

describe('orderLayers', () => {
  it('puts layers added out of turn in order, those missing left out', () => {
    const layers = ['map', 'b1', 'a2', 'a1', 'slot', 'top'];

    const map = fakeMap(layers);

    orderLayers(map as never, ['a1', 'a2', 'a3', 'b1'], 'slot');

    expect(layers).toEqual(['map', 'a1', 'a2', 'b1', 'slot', 'top']);
  });

  it('moves nothing already in order', () => {
    const map = fakeMap(['a1', 'a2', 'slot']);

    orderLayers(map as never, ['a1', 'a2'], 'slot');

    expect(map.moveLayer).not.toHaveBeenCalled();
  });

  it('brings a mark over from under another slot', () => {
    const other = bandSlot('route', 'lines');

    const slot = bandSlot('data', 'lines');

    const layers = ['mark', 'route', other, 'line', slot];

    orderLayers(fakeMap(layers) as never, ['mark', 'line'], slot);

    expect(layers).toEqual(['route', other, 'mark', 'line', slot]);
  });
});
