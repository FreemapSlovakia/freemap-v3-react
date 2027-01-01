import { useMeasuredTrack } from '@features/dataViewer/hooks/useTrackReading.js';
import { trackReadingAt } from '@features/dataViewer/trackReading.js';
import { useRouteClock } from '@features/routePlanner/hooks/useRouteTimeAt.js';
import type { ChartRange, ElevationProfilePoint } from '../model/reducer.js';
import type { ElevationChartTarget } from '../model/target.js';
import { profilePointAtDistance } from '../profilePoint.js';

/**
 * How long a stretch of the profile takes: as recorded on a track, pauses
 * included, as planned on a route. Undefined where either end has no time.
 */
export function useRangeSeconds(
  range: ChartRange | null,
  points: ElevationProfilePoint[],
  target: ElevationChartTarget | null,
): number | undefined {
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

  // A route of straight lines alone takes none.
  return from !== undefined && to !== undefined && to > from
    ? to - from
    : undefined;
}
