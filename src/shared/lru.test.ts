import { describe, expect, it } from 'vitest';
import { lruSet, lruTrim } from './lru.js';

describe('lru', () => {
  it('drops the least recently used past the limit', () => {
    const map = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]);

    lruSet(map, 'a', 1);

    const evicted: string[] = [];

    lruTrim(map, 2, (_, key) => evicted.push(key));

    expect([...map.keys()]).toEqual(['c', 'a']);
    expect(evicted).toEqual(['b']);
  });
});
