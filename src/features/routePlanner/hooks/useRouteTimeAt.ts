import { formatDuration } from '@shared/durationFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  useDateTimeFormat,
  WEEKDAY_TIME,
} from '@shared/hooks/useDateTimeFormat.js';
import { useMemo } from 'react';
import { routeClock } from '../model/routeProfile.js';
import { isTimed, legStops } from '../model/schedule.js';

/**
 * The seconds the active route takes to a distance along it, the stops counted
 * in with a set departure. Undefined while not `enabled`, or where the route has
 * no duration.
 */
export function useRouteClock(
  enabled: boolean,
): ((meters: number) => number | undefined) | undefined {
  const alternative = useAppSelector(({ routePlanner }) =>
    enabled
      ? routePlanner.alternatives[routePlanner.activeAlternativeIndex]
      : undefined,
  );

  const departure = useAppSelector((state) => state.routePlanner.departure);

  const mode = useAppSelector((state) => state.routePlanner.mode);

  const points = useAppSelector((state) => state.routePlanner.points);

  return useMemo(
    () =>
      alternative && isTimed(alternative.duration)
        ? routeClock(
            alternative,
            // Legs not yet recomputed for changed points would take wrong stops.
            departure !== null && alternative.legs.length === points.length - 1
              ? legStops(mode, points)
              : [],
            departure ?? undefined,
          )
        : undefined,
    [alternative, departure, mode, points],
  );
}

/**
 * When the active route reaches a distance along it, as text: the time from the
 * start, and with a set departure the time of day. Undefined while not `enabled`.
 */
export function useRouteTimeAt(
  enabled: boolean,
): (meters: number | undefined) => string | undefined {
  const clock = useRouteClock(enabled);

  const departure = useAppSelector((state) => state.routePlanner.departure);

  const language = useAppSelector((state) => state.l10n.language);

  const format = useDateTimeFormat(WEEKDAY_TIME);

  return (meters) => {
    const seconds = meters === undefined ? undefined : clock?.(meters);

    if (seconds === undefined) {
      return undefined;
    }

    const elapsed = formatDuration(seconds, language, 'short', true);

    return departure === null
      ? elapsed
      : `${elapsed} · ${format.format(departure + seconds * 1000)}`;
  };
}
