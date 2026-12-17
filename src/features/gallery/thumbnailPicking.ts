import type { thinOrder } from './galleryStyle.js';
import { isWikimediaId } from './pictureIdPath.js';

/** A photo as its vector tile carries it, with where it is on the screen. */
export type ThumbnailCandidate = {
  id: number;
  lon: number;
  lat: number;
  x: number;
  y: number;
  rating?: number;
  takenAt?: number;
  createdAt?: number;
  premium?: boolean;
  userId?: number;
};

/**
 * Which photos get a thumbnail where not all fit: as the dots are stacked by
 * the colouring, then own ones before Wikimedia's, then the better rated, then
 * the newer.
 */
export function compareThumbnails(
  order: ReturnType<typeof thinOrder>,
  myUserId: number | null,
): (a: ThumbnailCandidate, b: ThumbnailCandidate) => number {
  const rank = (p: ThumbnailCandidate): number => {
    switch (order) {
      case 'own':
        return 0;
      case 'mine':
        return p.userId === myUserId ? 1 : 0;
      case 'premium':
        return p.premium ? 1 : 0;
      default:
        return p[order] ?? 0;
    }
  };

  return (a, b) =>
    rank(b) - rank(a) ||
    Number(isWikimediaId(a.id)) - Number(isWikimediaId(b.id)) ||
    (b.rating ?? 0) - (a.rating ?? 0) ||
    Math.abs(b.id) - Math.abs(a.id);
}

/** The first of the candidates, in their order, whose boxes don't overlap. */
export function pickThumbnails<T extends { x: number; y: number }>(
  candidates: Iterable<T>,
  width: number,
  height: number,
  limit: number,
): T[] {
  const picked: T[] = [];

  // A cell is a box large, so only its neighbours can overlap.
  const cells = new Map<string, T[]>();

  for (const candidate of candidates) {
    if (picked.length >= limit) {
      break;
    }

    const cx = Math.floor(candidate.x / width);

    const cy = Math.floor(candidate.y / height);

    let free = true;

    for (let i = cx - 1; free && i <= cx + 1; i++) {
      for (let j = cy - 1; free && j <= cy + 1; j++) {
        free = !cells
          .get(`${i},${j}`)
          ?.some(
            (other) =>
              Math.abs(other.x - candidate.x) < width &&
              Math.abs(other.y - candidate.y) < height,
          );
      }
    }

    if (free) {
      picked.push(candidate);

      const key = `${cx},${cy}`;

      const cell = cells.get(key);

      if (cell) {
        cell.push(candidate);
      } else {
        cells.set(key, [candidate]);
      }
    }
  }

  return picked;
}
