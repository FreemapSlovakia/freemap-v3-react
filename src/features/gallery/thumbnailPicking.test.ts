import { describe, expect, it } from 'vitest';
import {
  compareThumbnails,
  pickThumbnails,
  type ThumbnailCandidate,
} from './thumbnailPicking.js';

const photo = (
  id: number,
  props: Partial<ThumbnailCandidate> = {},
): ThumbnailCandidate => ({ id, lon: 0, lat: 0, x: 0, y: 0, ...props });

describe('pickThumbnails', () => {
  it('leaves out a photo whose box overlaps an earlier one', () => {
    const picked = pickThumbnails(
      [
        photo(1, { x: 60, y: 60 }),
        photo(2, { x: 120, y: 100 }),
        photo(3, { x: 124, y: 60 }),
        photo(4, { x: -5, y: 60 }),
      ],
      64,
      70,
      10,
    );

    expect(picked.map(({ id }) => id)).toEqual([1, 3, 4]);
  });

  it('stops at the limit', () => {
    const photos = Array.from({ length: 20 }, (_, i) =>
      photo(i, { x: i * 100 }),
    );

    expect(pickThumbnails(photos, 64, 70, 5)).toHaveLength(5);
  });
});

describe('compareThumbnails', () => {
  const ids = (
    photos: ThumbnailCandidate[],
    ...args: Parameters<typeof compareThumbnails>
  ) => photos.toSorted(compareThumbnails(...args)).map(({ id }) => id);

  it('puts the better rated first, then the newer', () => {
    expect(
      ids(
        [photo(1, { rating: 3 }), photo(2, { rating: 4 }), photo(3)],
        'own',
        null,
      ),
    ).toEqual([2, 1, 3]);

    expect(ids([photo(1), photo(2)], 'own', null)).toEqual([2, 1]);
  });

  it('puts own photos before Wikimedia ones, unless the colouring differs', () => {
    expect(
      ids([photo(-9, { rating: 5 }), photo(-10), photo(1)], 'own', null),
    ).toEqual([1, -9, -10]);

    expect(ids([photo(-9), photo(-10)], 'own', null)).toEqual([-10, -9]);

    expect(
      ids(
        [photo(1, { takenAt: 1 }), photo(-9, { takenAt: 2 })],
        'takenAt',
        null,
      ),
    ).toEqual([-9, 1]);
  });

  it('puts what the colouring puts on top before the rating', () => {
    expect(
      ids([photo(1, { rating: 5 }), photo(2, { userId: 7 })], 'mine', 7),
    ).toEqual([2, 1]);

    expect(
      ids(
        [photo(1, { rating: 5, takenAt: 1 }), photo(2, { takenAt: 2 })],
        'takenAt',
        null,
      ),
    ).toEqual([2, 1]);
  });
});
