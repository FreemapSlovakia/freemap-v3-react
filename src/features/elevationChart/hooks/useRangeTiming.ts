import { useMeasuredTrack } from '@features/dataViewer/hooks/useTrackReading.js';
import {
  movingSpeed,
  trackReadingAt,
} from '@features/dataViewer/trackReading.js';
import { useRouteClock } from '@features/routePlanner/hooks/useRouteTimeAt.js';
import { useMemo } from 'react';
import type { ChartRange, ElevationProfilePoint } from '../model/reducer.js';
import type { ElevationChartTarget } from '../model/target.js';
import { profilePointAtDistance } from '../profilePoint.js';

/**
 * How long a stretch of the profile takes: as recorded on a track, pauses
 * included, as planned on a route; undefined where either end has no time. And
 * a track's average speed there, in m/s, the pauses left out.
 */
export function useRangeTiming(
  range: ChartRange | null,
  points: ElevationProfilePoint[],
  target: ElevationChartTarget | null,
): { seconds: number | undefined; speed: number | undefined } {
  const track = useMeasuredTrack(
    range !== null && target?.type === 'track-viewer',
  );

  const clock = useRouteClock(
    range !== null && target?.type === 'route-planner',
  );

  const secondsAt = (meters: number, leaving: boolean): number | undefined => {
    if (!track) {
      return clock?.(meters);
    }

    const place = profilePointAtDistance(points, meters);

    const time = place && trackReadingAt(track, meters, place, leaving)?.time;

    return time === undefined ? undefined : time / 1000;
  };

  const from = range ? secondsAt(range.from, false) : undefined;

  const to = range ? secondsAt(range.to, true) : undefined;

  const seconds =
    from !== undefined && to !== undefined && to > from ? to - from : undefined;

  const speed = useMemo(
    () => track && range && movingSpeed(track, range.from, range.to),
    [track, range],
  );

  return { seconds, speed: speed ?? undefined };
}
