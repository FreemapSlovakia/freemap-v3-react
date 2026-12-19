import { ElevationIcon } from '@shared/components/ElevationIcon.js';
import { Fragment, type JSX } from 'react';
import type { IconType } from 'react-icons';
import {
  FaBatteryEmpty,
  FaBatteryFull,
  FaBatteryHalf,
  FaBatteryQuarter,
  FaBatteryThreeQuarters,
  FaClock,
  FaRegComment,
  FaSignal,
  FaTachometerAlt,
} from 'react-icons/fa';
import type { TrackPoint } from '../model/types.js';

/** A tracked point's tooltip: when, and what the device sent with it. */
export function tooltipText(
  df: Intl.DateTimeFormat,
  nf: Intl.NumberFormat,
  { battery, ts, gsmSignal, speed, message, altitude }: TrackPoint,
  label?: string | null,
): JSX.Element {
  // TODO bearing

  const items: [string, IconType, string][] = [];

  if (typeof altitude === 'number') {
    items.push(['alt', ElevationIcon, `${nf.format(altitude)} m`]);
  }

  if (typeof speed === 'number') {
    items.push(['speed', FaTachometerAlt, `${nf.format(speed * 3.6)} km/h`]);
  }

  if (typeof gsmSignal === 'number') {
    items.push(['signal', FaSignal, `${gsmSignal} %`]);
  }

  if (typeof battery === 'number') {
    items.push([
      'battery',
      battery < 12.5
        ? FaBatteryEmpty
        : battery < 25 + 12.5
          ? FaBatteryQuarter
          : battery < 50 + 12.5
            ? FaBatteryHalf
            : battery < 75 + 12.5
              ? FaBatteryThreeQuarters
              : FaBatteryFull,
      `${battery} %`,
    ]);
  }

  return (
    <div>
      {label && (
        <div>
          <b>{label}</b>
        </div>
      )}
      <div>
        <FaClock /> {df.format(ts)}
      </div>
      <div>
        {items.map(([key, Icon, text], i) => (
          <Fragment key={key}>
            <Icon /> {text}
            {i < items.length - 1 ? ' · ' : null}
          </Fragment>
        ))}
      </div>
      {message && (
        <div>
          <FaRegComment /> {message}
        </div>
      )}
    </div>
  );
}
