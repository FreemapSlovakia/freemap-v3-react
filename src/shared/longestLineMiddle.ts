import { along } from '@turf/along';
import { lineString } from '@turf/helpers';
import { length } from '@turf/length';
import type { Position } from 'geojson';

type Measured = { km: number; middle?: Position };

// Long tracks are slow to measure, and asked for again on each selection; the
// store replaces a line's coordinates, never changes them in place.
const measured = new WeakMap<Position[], Measured>();

function measure(coordinates: Position[]): Measured {
  let entry = measured.get(coordinates);

  if (!entry) {
    entry = { km: length(lineString(coordinates)) };

    measured.set(coordinates, entry);
  }

  return entry;
}

/** The point halfway along the longest of the lines; undefined where none has two points. */
export function longestLineMiddle(lines: Position[][]): Position | undefined {
  let longest: Position[] | undefined;

  for (const line of lines) {
    if (
      line.length > 1 &&
      (!longest || measure(line).km > measure(longest).km)
    ) {
      longest = line;
    }
  }

  if (!longest) {
    return undefined;
  }

  const entry = measure(longest);

  entry.middle ??= along(
    lineString(longest),
    entry.km / 2,
  ).geometry.coordinates;

  return entry.middle;
}
