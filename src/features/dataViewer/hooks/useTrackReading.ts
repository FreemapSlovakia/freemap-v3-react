import type { ElevationProfilePoint } from '@features/elevationChart/model/reducer.js';
import { formatDuration } from '@shared/durationFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  useDateTimeFormat,
  WEEKDAY_TIME,
} from '@shared/hooks/useDateTimeFormat.js';
import { useMemo } from 'react';
import { shownVertexValues } from '../components/VertexValues.js';
import {
  isProfileValue,
  type MeasuredTrack,
  measureTrack,
  trackReadingAt,
} from '../trackReading.js';
import { resolveActiveTrack, type TrackLine } from '../trackSelection.js';
import type { VertexField } from '../vertexValues.js';

const NO_FIELDS: VertexField[] = [];

/** The active track, measured for reading; undefined while not `enabled`. */
export function useMeasuredTrack(enabled: boolean): MeasuredTrack | undefined {
  const feature = useActiveTrack(enabled);

  return useMemo(() => feature && measureTrack(feature), [feature]);
}

const useActiveTrack = (enabled: boolean): TrackLine | undefined =>
  useAppSelector(({ trackViewer }) =>
    enabled
      ? resolveActiveTrack(
          trackViewer.trackGeojson,
          trackViewer.activeTrackIndex,
        )?.feature
      : undefined,
  );

/**
 * What the active track recorded at a place of its profile: when, as the time
 * from the start and of day, and the values of the nearest recorded point.
 */
export function useTrackReading(
  /** Whether the profile is the track's. */
  enabled: boolean,
  point: ElevationProfilePoint | null,
): { time: string | undefined; fields: VertexField[] } {
  const feature = useActiveTrack(enabled);

  const track = useMeasuredTrack(enabled);

  const language = useAppSelector((state) => state.l10n.language);

  const format = useDateTimeFormat(WEEKDAY_TIME);

  const reading =
    track && point ? trackReadingAt(track, point.distance, point) : undefined;

  const part = reading?.part;

  const vertex = reading?.vertex;

  const fields = useMemo(
    () =>
      part === undefined || vertex === undefined
        ? NO_FIELDS
        : shownVertexValues(feature, part, vertex).filter(isProfileValue),
    [feature, part, vertex],
  );

  const time = reading?.time;

  const seconds =
    time === undefined || track?.start === undefined
      ? undefined
      : (time - track.start) / 1000;

  return {
    time:
      time === undefined
        ? undefined
        : [
            // Joined tracks may run back in time, which makes no duration.
            ...(seconds !== undefined && seconds >= 0
              ? [formatDuration(seconds, language, 'short', true)]
              : []),
            format.format(time),
          ].join(' · '),
    fields,
  };
}
