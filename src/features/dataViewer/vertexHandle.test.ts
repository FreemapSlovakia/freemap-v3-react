import { describe, expect, it } from 'vitest';
import { isBesideOwn } from './vertexHandle.js';

const vertices = [
  [0, 0],
  [1, 0],
  [2, 0],
];

describe('isBesideOwn', () => {
  it("takes a line's ends, which have one neighbour", () => {
    const line = { ring: false, vertices };

    expect(isBesideOwn(line, { kind: 'v', vertex: 0 }, [5, 5])).toBe(false);

    expect(isBesideOwn(line, { kind: 'v', vertex: 2 }, [5, 5])).toBe(false);

    expect(isBesideOwn(line, { kind: 'v', vertex: 2 }, [1, 0])).toBe(true);

    expect(isBesideOwn(line, { kind: 'v', vertex: 2 }, [0, 0])).toBe(false);
  });

  it("goes round a ring, and takes a segment's both ends", () => {
    const ring = { ring: true, vertices };

    expect(isBesideOwn(ring, { kind: 'v', vertex: 0 }, [2, 0])).toBe(true);

    expect(isBesideOwn(ring, { kind: 'm', vertex: 2 }, [2, 0])).toBe(true);

    expect(isBesideOwn(ring, { kind: 'm', vertex: 2 }, [0, 0])).toBe(true);

    expect(isBesideOwn(ring, { kind: 'm', vertex: 2 }, [1, 0])).toBe(false);
  });
});
