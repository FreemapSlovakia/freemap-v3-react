import type { Feature, FeatureCollection, LineString } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import {
  type ColorizedPoint,
  type ColorPalette,
  noDataRuns,
  paletteColorAt,
  rgbCss,
} from './colorize.js';

export type ColorizedRun = {
  /** Which of the lines given it is. */
  index: number;
  line: Feature<LineString>;
  /** `line-gradient` over `line-progress`, a color per stretch. */
  gradient: ExpressionSpecification;
};

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

// Steps per stretch, its color interpolated between its ends: one would show
// as a band at high zooms, where a stretch spans many pixels.
const SUBSTEPS = 4;

const coordinates = (points: ColorizedPoint[]) =>
  points.map(({ lat, lon }) => [lon, lat]);

/**
 * A stretch's length as the map draws it, `line-progress` being measured on
 * the projected line: the Mercator scale grows by 1/cos(lat).
 */
function projectedLength(a: ColorizedPoint, b: ColorizedPoint): number {
  const k = Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));

  return Math.hypot((b.lon - a.lon) * k, b.lat - a.lat) / k;
}

/**
 * A colorized line as MapLibre draws it: each line one feature, colored by a
 * stepped `line-gradient` — a few stops per stretch, its color interpolated
 * between its ends, neighbours of one color merged, a stretch without a value
 * transparent. Stepped, as MapLibre sizes its texture to the line, where an
 * interpolated one gets 256 colors for the whole of it. A line with nothing
 * to color gives no run. The stretches without a value are `noData`, each
 * with the `index` of its line.
 */
export function colorizedRuns(
  lines: ColorizedPoint[][],
  palette: ColorPalette,
): {
  runs: ColorizedRun[];
  noData: FeatureCollection<LineString, { index: number }>;
} {
  const runs: ColorizedRun[] = [];

  const noData: FeatureCollection<LineString, { index: number }> = {
    type: 'FeatureCollection',
    features: [],
  };

  for (const [index, points] of lines.entries()) {
    const lengths = points
      .slice(1)
      .map((point, i) => projectedLength(points[i]!, point));

    const total = lengths.reduce((a, b) => a + b, 0);

    const colorOf = (i: number, step: number) => {
      const a = points[i]!;

      const b = points[i + 1]!;

      return a.gap || b.gap
        ? TRANSPARENT
        : rgbCss(
            paletteColorAt(
              palette,
              a.color + ((b.color - a.color) * (step + 0.5)) / SUBSTEPS,
            ),
          );
    };

    for (const run of noDataRuns(points)) {
      noData.features.push({
        type: 'Feature',
        properties: { index },
        geometry: { type: 'LineString', coordinates: coordinates(run) },
      });
    }

    // Where a category changes, two points share a place: no stretch to color.
    const stretches = [...lengths.keys()].filter((i) => lengths[i]! > 0);

    if (!stretches.some((i) => colorOf(i, 0) !== TRANSPARENT)) {
      continue;
    }

    const first = colorOf(stretches[0]!, 0);

    let color = first;

    const stops: (number | string)[] = [];

    let progress = 0;

    let lastStop = 0;

    for (const i of stretches) {
      for (let step = 0; step < SUBSTEPS; step++) {
        const next = colorOf(i, step);

        // Strictly rising stops, and none where the color stays.
        if (next !== color && progress > lastStop) {
          stops.push(progress, next);

          color = next;

          lastStop = progress;
        }

        progress += lengths[i]! / total / SUBSTEPS;
      }
    }

    runs.push({
      index,
      line: {
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: coordinates(points) },
      },
      gradient: [
        'step',
        ['line-progress'],
        first,
        // MapLibre refuses a step without a stop, as a line of one color has.
        ...(stops.length ? stops : [1, color]),
      ] as ExpressionSpecification,
    });
  }

  return { runs, noData };
}
