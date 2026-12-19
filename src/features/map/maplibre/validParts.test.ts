import type { StyleSpecification } from 'maplibre-gl';
import { beforeEach, expect, test, vi } from 'vitest';
import { validParts } from './validParts.js';

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

const line = (id: string, source: string, paint = {}) => ({
  id,
  type: 'line',
  source,
  'source-layer': 'roads',
  paint,
});

const style = (sources: object, layers: object[]) =>
  ({ version: 8, sources, layers }) as unknown as StyleSpecification;

const tiles = { type: 'vector', url: 'https://x/tiles.json' };

test('a valid style stays as it is', () => {
  const valid = style({ a: tiles }, [line('1', 'a')]);

  expect(validParts(valid)).toBe(valid);
});

test('only the invalid layers are left out', () => {
  const { layers } = validParts(
    style({ a: tiles }, [
      line('1', 'a'),
      line('2', 'a', { 'line-unheard-of': 1 }),
      line('3', 'missing'),
      line('1', 'a'),
      line('4', 'a'),
    ]),
  );

  expect(layers.map((layer) => layer.id)).toEqual(['1', '4']);
});

test('the layers of an invalid source go with it', () => {
  const { sources, layers } = validParts(
    style({ a: tiles, 'b.c': { type: 'unheard-of' } }, [
      line('1', 'a'),
      line('2', 'b.c'),
    ]),
  );

  expect(Object.keys(sources)).toEqual(['a']);

  expect(layers.map((layer) => layer.id)).toEqual(['1']);
});
