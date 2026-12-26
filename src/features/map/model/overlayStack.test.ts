import { describe, expect, it } from 'vitest';
import { mergeFeatures, moveInStack, overlayStack } from './overlayStack.js';

const items = [
  { type: 'shading', zIndex: 2 },
  { type: 'trails', zIndex: 5 },
  { type: 'cadastre', zIndex: 3 },
  { type: 'custom' },
];

describe('overlayStack', () => {
  it('orders by default z-index', () => {
    expect(overlayStack(items, [])).toEqual([
      'trails',
      'cadastre',
      'shading',
      'custom',
    ]);
  });

  it('keeps the user’s order and slots in the rest by z-index', () => {
    // `trails` isn't in the order: above the first one it outranks.
    expect(overlayStack(items, ['cadastre', 'custom', 'shading'])).toEqual([
      'trails',
      'cadastre',
      'custom',
      'shading',
    ]);

    expect(overlayStack(items, ['shading', 'cadastre', 'custom'])).toEqual([
      'trails',
      'shading',
      'cadastre',
      'custom',
    ]);
  });

  it('puts the later of equal z-indexes above', () => {
    expect(
      overlayStack(
        [{ type: 'builtIn' }, { type: 'custom' }, { type: 'offline' }],
        [],
      ),
    ).toEqual(['offline', 'custom', 'builtIn']);
  });

  it('keeps equal z-indexes in place whichever of them is in the order', () => {
    const equal = [{ type: 'a' }, { type: 'b' }, { type: 'c' }];

    expect(overlayStack(equal, ['b'])).toEqual(['c', 'b', 'a']);

    expect(overlayStack(equal, ['a'])).toEqual(['c', 'b', 'a']);
  });

  it('ignores unknown types in the order', () => {
    expect(
      overlayStack(items, ['gone', 'shading', 'trails', 'cadastre']),
    ).toEqual(['shading', 'trails', 'cadastre', 'custom']);
  });
});

describe('mergeFeatures', () => {
  const maps = ['trails', 'shading', 'cadastre'];

  it('puts the features over every map unless told otherwise', () => {
    expect(mergeFeatures(maps, new Set(maps), ['route', 'I'])).toEqual([
      'route',
      'I',
      ...maps,
    ]);
  });

  it('puts the maps named over a feature there', () => {
    expect(
      mergeFeatures(maps, new Set(maps), ['route', 'gone', 'trails', 'I']),
    ).toEqual(['route', 'trails', 'I', 'shading', 'cadastre']);
  });

  it('keeps a map under one above it on the map, which covers no feature', () => {
    const order = ['shading', 'route', 'I'];

    expect(mergeFeatures(maps, new Set(maps), order)).toEqual([
      'route',
      'I',
      ...maps,
    ]);

    // `trails` turned off is above nothing.
    expect(
      mergeFeatures(maps, new Set(['shading', 'cadastre']), order),
    ).toEqual(['shading', 'route', 'I', 'trails', 'cadastre']);
  });

  it('takes the order of the maps over features from the map', () => {
    expect(
      mergeFeatures(maps, new Set(maps), ['shading', 'route', 'trails', 'I']),
    ).toEqual(['trails', 'route', 'shading', 'I', 'cadastre']);
  });
});

describe('moveInStack', () => {
  // Photos (`I`) and changesets have no row now.
  const stack = ['data', 'route', 'changesets', 'I', 'trails', 'shading'];

  const shown = new Set(['data', 'route', 'trails', 'shading']);

  it('brings a map dragged over a feature and back where it was', () => {
    const over = moveInStack(stack, shown, 'trails', 'route');

    expect(over).toEqual([
      'data',
      'trails',
      'route',
      'changesets',
      'I',
      'shading',
    ]);

    expect(moveInStack(over, shown, 'trails', 'route')).toEqual(stack);
  });

  it('keeps a feature over the hidden ones it is over by default', () => {
    expect(moveInStack(stack, shown, 'data', 'route')).toEqual([
      'route',
      'data',
      'changesets',
      'I',
      'trails',
      'shading',
    ]);

    const under = moveInStack(stack, shown, 'route', 'trails');

    expect(under).toEqual([
      'data',
      'changesets',
      'I',
      'trails',
      'route',
      'shading',
    ]);

    expect(moveInStack(under, shown, 'route', 'trails')).toEqual(stack);
  });

  it('moves to either end', () => {
    expect(moveInStack(stack, shown, 'shading', 'data')[0]).toBe('shading');

    expect(moveInStack(stack, shown, 'data', 'shading').at(-1)).toBe('data');
  });
});
