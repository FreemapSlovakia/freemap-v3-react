import { toEpochMs } from '@shared/dateUtils.js';
import { lineSegments, trackTimeSegments } from '@shared/geoutils.js';
import type { AttributionDef } from '@shared/mapDefinitions.js';
import { distance } from '@turf/distance';
import type { Feature, LineString, MultiLineString, Position } from 'geojson';
import type { ElevationProfilePoint } from './model/reducer.js';

// The profile points plus, index-aligned, each point's recorded time (epoch ms)
// when available — empty/undefined when the source has no per-point time (the
// API-sampled path), in which case waypoints fall back to spatial pairing.
// `attributions` are the credits the API resolved for the points it answered.
export interface ResolvedProfile {
  points: ElevationProfilePoint[];
  times: (number | undefined)[];
  attributions: AttributionDef[];
}

// A point that breaks the chart line between two recording segments: a
// non-finite `ele` (so the chart splits the line), placed at the segment-end
// distance — no straight-line jump across the pause is counted.
export function gapPoint(
  prevTail: Position,
  dist: number,
  climbUp: number,
  climbDown: number,
): ElevationProfilePoint {
  return {
    lat: prevTail[1]!,
    lon: prevTail[0]!,
    ele: Number.NaN,
    distance: dist,
    climbUp,
    climbDown,
  };
}

/** The profile of a line's own elevation, its gaps included. */
export function localProfile(
  trackGeojson: Feature<LineString | MultiLineString>,
): ResolvedProfile {
  let dist = 0;

  let prevPt: Position | undefined;

  let climbUp = 0;

  let climbDown = 0;

  let prevEle: number | undefined;

  const elevationProfilePoints: ElevationProfilePoint[] = [];

  const times: (number | undefined)[] = [];

  const segments = lineSegments(trackGeojson.geometry);

  const coordTimes = trackTimeSegments(trackGeojson);

  for (let s = 0; s < segments.length; s++) {
    // An interruption between recording segments: break the chart line, reset
    // the climb baseline, and don't count the straight-line jump as distance.
    if (s > 0 && prevPt) {
      elevationProfilePoints.push(gapPoint(prevPt, dist, climbUp, climbDown));

      times.push(undefined);

      prevPt = undefined;

      prevEle = undefined;
    }

    const segment = segments[s]!;

    // Positional, so a mismatched pair would time every point by its neighbour
    // rather than itself — a producer that reshapes the line has to drop them.
    const raw = coordTimes[s];

    const segTimes = raw?.length === segment.length ? raw : [];

    for (let j = 0; j < segment.length; j++) {
      const pt = segment[j]!;

      const [lon, lat, ele] = pt;

      if (prevPt) {
        dist += distance([lon, lat], prevPt, { units: 'meters' });
      }

      // A missing `z` breaks the climb accumulation: we don't know the terrain
      // across the gap, so it resets the baseline rather than counting a bogus
      // jump to/from it.
      if (Number.isFinite(ele)) {
        if (prevEle !== undefined) {
          const d = ele! - prevEle;

          if (d > 0) {
            climbUp += d;
          } else {
            climbDown -= d;
          }
        }

        prevEle = ele!;
      } else {
        prevEle = undefined;
      }

      elevationProfilePoints.push({
        lat: lat!,
        lon: lon!,
        // A coordinate without a finite `z` becomes a gap in the chart.
        ele: Number.isFinite(ele) ? ele! : Number.NaN,
        distance: dist,
        climbUp,
        climbDown,
      });

      times.push(toEpochMs(segTimes[j]));

      prevPt = pt;
    }
  }

  // The elevation is the feature's own, so only its owner can name a source for
  // it — nothing is read here.
  return { points: elevationProfilePoints, times, attributions: [] };
}
