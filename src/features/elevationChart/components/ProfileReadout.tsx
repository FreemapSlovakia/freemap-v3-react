import { useMessages } from '@features/l10n/l10nInjector.js';
import { useColorizerMessages } from '@shared/colorizers/translations/useColorizerMessages.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import type { ReactElement } from 'react';
import { FaClock } from 'react-icons/fa';
import { gradeAt } from '../grade.js';
import type { ColorizedValue } from '../hooks/useColorizedValue.js';
import type { ElevationProfilePoint } from '../model/reducer.js';
import { gradeWindowMeters } from '../model/settingsReducer.js';

/** The figures at a place along a profile; each line only where known. */
export function ProfileReadout({
  point,
  points,
  colorized,
  time,
}: {
  point: ElevationProfilePoint;
  /** The profile the point is on. */
  points: ElevationProfilePoint[];
  /** What the colorize mode reads there. */
  colorized: ColorizedValue | undefined;
  /** When the place is reached. */
  time: string | undefined;
}): ReactElement {
  const m = useMessages();

  const cm = useColorizerMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const grade = useAppSelector((state) =>
    gradeAt(
      points,
      point,
      gradeWindowMeters(state.elevationSettings.gradeWindow),
    ),
  );

  const nf0 = useNumberFormat({
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  // Signed, so the readout says which way the slope goes.
  const nfSigned1 = useNumberFormat({
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  });

  const elevated = Number.isFinite(point.ele);

  return (
    <>
      → {formatDistance(point.distance, language)}
      {elevated && (
        <>
          {' ▴ '}
          {nf0.format(point.ele)} {m?.general.masl}
        </>
      )}
      {time !== undefined && (
        <>
          <br /> <FaClock /> {time}
        </>
      )}
      {elevated &&
        typeof point.climbUp === 'number' &&
        typeof point.climbDown === 'number' && (
          <>
            <br />
            {' ↑ '}
            {nf0.format(point.climbUp)} m{' ↓ '}
            {nf0.format(point.climbDown)} m
          </>
        )}
      {grade !== undefined && (
        <>
          <br />
          {' ∡ '}
          {nfSigned1.format(grade * 100)} % (
          {nfSigned1.format((Math.atan(grade) * 180) / Math.PI)}°)
        </>
      )}
      {/* The elevation is in the first line already. */}
      {colorized && colorized.mode !== 'elevation' && (
        <>
          <br /> {cm && `${cm.mode[colorized.mode]}: `}
          {colorized.value}
        </>
      )}
    </>
  );
}
