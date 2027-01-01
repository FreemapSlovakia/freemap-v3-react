import type { Climb } from './routeProfile.js';

/** Whole metres, held to their unit by a non-breaking space. */
const formatMeters = (meters: number, unit: string, language: string) =>
  `${new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(meters)}\u00a0${unit}`;

/** An elevation, `masl` being the unit's wording. */
export const formatElevation = (
  ele: number,
  masl: string | undefined,
  language: string,
): string => formatMeters(ele, masl ?? 'm', language);

export const formatClimb = ({ up, down }: Climb, language: string): string =>
  `↑\u00a0${formatMeters(up, 'm', language)} ↓\u00a0${formatMeters(down, 'm', language)}`;
