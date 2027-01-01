import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { formatDuration } from '@shared/durationFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  useDateTimeFormat,
  WEEKDAY_TIME,
} from '@shared/hooks/useDateTimeFormat.js';
import type { ReactElement } from 'react';
import { formatClimb, formatElevation } from '../model/formatHeight.js';
import type { RouteFigures } from '../model/routeFigures.js';
import { isTimed } from '../model/schedule.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

/**
 * A route's figures as its labels and the itinerary show them; each line only
 * where its value is given (`tolled` where above zero).
 */
export function RouteSummary({
  distance,
  duration,
  distanceDiff,
  durationDiff,
  ele,
  climb,
  climbDiff,
  tolled,
  withStops,
  arrival,
  passing,
  leave,
}: RouteFigures & {
  tolled?: number;
  /** Seconds, stops included. */
  withStops?: number;
  /** Epoch ms. */
  arrival?: number;
  /** In place of the arrival where the route only goes through, epoch ms. */
  passing?: number;
  /** When the route goes on from a stop, epoch ms. */
  leave?: number;
}): ReactElement {
  const rpm = useRoutePlannerMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const format = useDateTimeFormat(WEEKDAY_TIME);

  return (
    <div>
      <div className="text-nowrap">
        <Text m={rpm}>
          {(rpm) =>
            rpm.distance({
              value: formatDistance(distance, language),
              diff:
                distanceDiff === undefined
                  ? undefined
                  : formatDistance(distanceDiff, language),
            })
          }
        </Text>
      </div>

      {isTimed(duration) && (
        <div className="text-nowrap">
          <Text m={rpm}>
            {(rpm) =>
              rpm.duration({
                value: formatDuration(duration, language, 'short', true),
                diff:
                  durationDiff !== undefined && isTimed(durationDiff)
                    ? formatDuration(durationDiff, language, 'short', true)
                    : undefined,
              })
            }
          </Text>
        </div>
      )}

      {ele !== undefined && <RouteElevation ele={ele} />}

      {climb && (
        <div className="text-nowrap">
          <Text m={rpm}>
            {(rpm) =>
              rpm.climb({
                value: formatClimb(climb, language),
                diff: climbDiff && formatClimb(climbDiff, language),
              })
            }
          </Text>
        </div>
      )}

      {tolled !== undefined && tolled > 0 && (
        <div className="text-nowrap">
          <Text m={rpm}>
            {(rpm) => rpm.tolled({ value: formatDistance(tolled, language) })}
          </Text>
        </div>
      )}

      {withStops !== undefined && (
        <div className="text-nowrap">
          <Text m={rpm}>
            {(rpm) =>
              rpm.withStops({
                duration: formatDuration(withStops, language, 'short', true),
              })
            }
          </Text>
        </div>
      )}

      {arrival !== undefined && (
        <div className="text-nowrap">
          <Text m={rpm}>
            {(rpm) => rpm.arrival({ time: format.format(arrival) })}
          </Text>
        </div>
      )}

      {passing !== undefined && (
        <div className="text-nowrap">
          <Text m={rpm}>
            {(rpm) => rpm.passing({ time: format.format(passing) })}
          </Text>
        </div>
      )}

      {leave !== undefined && <RouteDeparture time={leave} />}
    </div>
  );
}

export function RouteElevation({ ele }: { ele: number }): ReactElement {
  const m = useMessages();

  const rpm = useRoutePlannerMessages();

  const language = useAppSelector((state) => state.l10n.language);

  return (
    <div className="text-nowrap">
      <Text m={rpm}>
        {(rpm) =>
          rpm.elevation({
            value: formatElevation(ele, m?.general.masl, language),
          })
        }
      </Text>
    </div>
  );
}

/** When the route leaves a point. */
export function RouteDeparture({
  time,
}: {
  /** Epoch ms. */
  time: number;
}): ReactElement {
  const rpm = useRoutePlannerMessages();

  const format = useDateTimeFormat(WEEKDAY_TIME);

  return (
    <div className="text-nowrap">
      <Text m={rpm}>
        {(rpm) => rpm.departure({ time: format.format(time) })}
      </Text>
    </div>
  );
}

/** An embed's permanent label: the trip in a line, and its arrival. */
export function RouteLabel({
  distance,
  duration,
  arrival,
}: {
  distance: number;
  /** Seconds, stops included. */
  duration: number;
  /** Epoch ms; only from a set departure. */
  arrival?: number;
}): ReactElement {
  const rpm = useRoutePlannerMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const format = useDateTimeFormat(WEEKDAY_TIME);

  return (
    <div>
      <div className="fw-bold text-nowrap">
        {formatDistance(distance, language)}
        {isTimed(duration) &&
          ` · ${formatDuration(duration, language, 'short', true)}`}
      </div>

      {arrival !== undefined && (
        <div className="text-nowrap">
          <Text m={rpm}>
            {(rpm) => rpm.arrival({ time: format.format(arrival) })}
          </Text>
        </div>
      )}
    </div>
  );
}
