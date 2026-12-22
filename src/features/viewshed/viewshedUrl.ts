import type { LatLon } from '@shared/types/common.js';
import {
  EYE_MAX,
  GAMMA_MAX,
  nearestRadiusKm,
  TARGET_HEIGHT_MAX,
  VIEWSHED_DETAIL_ORDER,
  type ViewshedDetail,
  type ViewshedSettingsState,
  viewshedSettingsInitialState,
} from './model/settingsReducer.js';

/** What `viewshed-settings=` carries; the radius is `viewshed=`'s. */
type LinkedSettings = Omit<ViewshedSettingsState, 'radiusKm'>;

const SETTING_CODES: Record<keyof LinkedSettings, string> = {
  detail: 'd',
  eye: 'e',
  targetHeight: 't',
  color: 'c',
  gamma: 'g',
  alphaFloor: 'a',
};

const inRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max;

/**
 * `viewshed-settings=d:detailed/e:2/c:ff0000` — the settings the picture was
 * drawn with, so a link or an embed shows it so; only those off the defaults.
 */
export function serializeViewshedSettings(settings: LinkedSettings): string {
  return (Object.keys(SETTING_CODES) as (keyof LinkedSettings)[])
    .filter((key) => settings[key] !== viewshedSettingsInitialState[key])
    .map((key) => {
      const value = settings[key];

      return `${SETTING_CODES[key]}:${typeof value === 'string' ? value.replace(/^#/, '') : value}`;
    })
    .join('/');
}

/** The settings a `viewshed-settings=` names; one out of range is left out. */
export function parseViewshedSettings(param: string): Partial<LinkedSettings> {
  const out: Partial<LinkedSettings> = {};

  for (const part of param.split('/')) {
    const [code, raw = ''] = part.split(':', 2);

    const num = Number(raw);

    switch (code) {
      case 'd':
        if ((VIEWSHED_DETAIL_ORDER as readonly string[]).includes(raw)) {
          out.detail = raw as ViewshedDetail;
        }

        break;

      case 'e':
        if (raw && inRange(num, 0, EYE_MAX)) {
          out.eye = num;
        }

        break;

      case 't':
        if (raw && inRange(num, 0, TARGET_HEIGHT_MAX)) {
          out.targetHeight = num;
        }

        break;

      case 'c':
        if (/^[0-9a-f]{6}$/i.test(raw)) {
          out.color = `#${raw.toLowerCase()}`;
        }

        break;

      case 'g':
        if (raw && inRange(num, 1, GAMMA_MAX)) {
          out.gamma = num;
        }

        break;

      case 'a':
        if (raw && inRange(num, 0, 1)) {
          out.alphaFloor = num;
        }

        break;
    }
  }

  return out;
}

/** Digits `viewshed=` is written with, which is also what it is compared at. */
const COORD_DIGITS = 6;

/**
 * `viewshed=lat,lon,radiusKm` — where one stands and how far it looks. The
 * overlay itself is not in the link: arriving with a viewpoint renders it again.
 */
export function serializeViewshed(
  { lat, lon }: LatLon,
  radiusKm: number,
): string {
  return `${lat.toFixed(COORD_DIGITS)},${lon.toFixed(COORD_DIGITS)},${radiusKm}`;
}

/**
 * Whether two viewpoints are the same place *as the link writes them*: compared
 * at the digits it rounds to, or stepping through the history would pay for a
 * render on every step.
 */
export function sameViewpoint(a: LatLon, b: LatLon): boolean {
  return (
    a.lat.toFixed(COORD_DIGITS) === b.lat.toFixed(COORD_DIGITS) &&
    a.lon.toFixed(COORD_DIGITS) === b.lon.toFixed(COORD_DIGITS)
  );
}

export type ParsedViewshed = { viewpoint: LatLon; radiusKm?: number };

export function parseViewshed(param: string): ParsedViewshed | null {
  const parts = param.split(',');

  // Every component read, and the range checked: an empty one reads as `0`, so
  // `viewshed=,` would otherwise render Null Island, and a junk link would cost
  // several seconds of somebody else's server before the service refused it.
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !p.trim())) {
    return null;
  }

  const [lat, lon, radiusKm] = parts.map(Number) as [number, number, number?];

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  ) {
    return null;
  }

  return {
    viewpoint: { lat, lon },
    // Only a radius the control can be moved back to: the request is built from
    // whatever this says, and the service charges rays for it. One between the
    // stops is snapped to the nearest rather than dropped — a link written when
    // the near stops were offered would otherwise open at whatever the reader
    // happens to have stored, which is not the picture it was shared as.
    ...(radiusKm !== undefined && Number.isFinite(radiusKm) && radiusKm > 0
      ? { radiusKm: nearestRadiusKm(radiusKm) }
      : {}),
  };
}
