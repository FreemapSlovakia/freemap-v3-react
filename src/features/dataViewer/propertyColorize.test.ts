import type { Feature } from 'geojson';
import { describe, expect, it } from 'vitest';
import {
  categoriesOf,
  categoryColors,
  categoryKeys,
  defaultCategoryKey,
  frozenColorize,
  paletteColor,
  parsePropertyColorize,
  serializePropertyColorize,
} from './propertyColorize.js';

const zone = (properties: Record<string, unknown>): Feature => ({
  type: 'Feature',
  properties,
  geometry: { type: 'Point', coordinates: [19, 49] },
});

const features = [
  zone({ Označenie: 'A10', Zóna: 'A', 'fm:kind': 'feature' }),
  zone({ Označenie: 'A2', Zóna: 'A' }),
  zone({ Označenie: 'B1', Zóna: 'B', Výmera: 12.5 }),
  zone({ name: 'no data' }),
];

describe('propertyColorize', () => {
  it('offers the data keys, ours and the label left out', () => {
    expect(categoryKeys(features)).toEqual(['Označenie', 'Výmera', 'Zóna']);
  });

  it('orders values naturally', () => {
    expect(categoriesOf(features, 'Označenie')).toEqual(['A2', 'A10', 'B1']);
  });

  it('picks the key with the fewest groups, more than one', () => {
    expect(defaultCategoryKey(features)).toBe('Zóna');
  });

  it('picks the preferred key where it tells features apart', () => {
    const filed = features.map((f, i) =>
      zone({ ...f.properties, file: i % 3 ? 'B' : 'A' }),
    );

    expect(defaultCategoryKey(filed, 'file')).toBe('file');

    // Not where it is one value for all.
    expect(defaultCategoryKey(features, 'Zóna')).toBe('Zóna');
    expect(defaultCategoryKey(features, 'nothing')).toBe('Zóna');
  });

  it('colors from the palette, a picked color over it', () => {
    const colors = categoryColors(features, {
      key: 'Zóna',
      colors: { B: '#123456' },
    });

    expect([...colors]).toEqual([
      ['A', paletteColor(0)],
      ['B', '#123456'],
    ]);
  });

  it('keeps every color once frozen, a new value taking the first free one', () => {
    const frozen = frozenColorize(features, 'Označenie');

    expect(frozen.colors).toEqual({
      A2: paletteColor(0),
      A10: paletteColor(1),
      B1: paletteColor(2),
    });

    // A2 gone and A3 added: the others keep theirs, and A3 takes a fresh one
    // (A2 keeps its own, should it come back).
    const edited = [
      ...features.slice(0, 1),
      ...features.slice(2),
      zone({ Označenie: 'A3' }),
    ];

    expect(Object.fromEntries(categoryColors(edited, frozen))).toEqual({
      A3: paletteColor(3),
      A10: paletteColor(1),
      B1: paletteColor(2),
    });
  });

  it('reads no color off the object prototype', () => {
    const colors = categoryColors([zone({ k: 'constructor' })], {
      key: 'k',
      colors: {},
    });

    expect(colors.get('constructor')).toBe(paletteColor(0));

    // Nor a value off it, for a key no feature has.
    expect(categoriesOf(features, 'constructor')).toEqual([]);
  });

  it('runs past the palette without repeating', () => {
    const colors = Array.from({ length: 40 }, (_, i) => paletteColor(i));

    expect(new Set(colors).size).toBe(40);
    expect(colors.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
  });

  it('names only the key in a link past its budget', () => {
    const colors = Object.fromEntries(
      Array.from({ length: 500 }, (_, i) => [`parcel ${i}`, paletteColor(i)]),
    );

    expect(serializePropertyColorize({ key: 'id', colors })).toBe('id');
  });

  it('round-trips through the link', () => {
    const colorize = { key: 'Zóna', colors: { 'A, B': '#ff0000' } };

    expect(parsePropertyColorize(serializePropertyColorize(colorize)!)).toEqual(
      colorize,
    );

    expect(
      parsePropertyColorize(
        serializePropertyColorize({
          key: 'k',
          colors: { 'a\x1eb': '#ff0000' },
        })!,
      ),
    ).toEqual({ key: 'k', colors: {} });
  });
});
