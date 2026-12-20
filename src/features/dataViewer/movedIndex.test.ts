import { expect, it } from 'vitest';
import { movedIndex } from './movedIndex.js';

it('follows a move either way', () => {
  for (const [index, to] of [
    [1, 3],
    [3, 1],
    [0, 4],
    [2, 2],
  ] as const) {
    const before = ['a', 'b', 'c', 'd', 'e'];

    const after = before.toSpliced(index, 1).toSpliced(to, 0, before[index]!);

    for (const [at, name] of before.entries()) {
      expect(after[movedIndex(at, { index, to })]).toBe(name);
    }
  }
});
