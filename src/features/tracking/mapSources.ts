import type { MapFeature } from '@features/map/mapController.js';

export const TRACKING_SOURCE = 'fm-tracking';

/** A device's feature id: its token, free text, without `/` and `#`. */
export const deviceId = (token: string) => encodeURIComponent(token);

/** The token in the id of a device's marker, point or line. */
export const tokenOfFeatureId = (id: string): string =>
  decodeURIComponent(id.split(/[/#]/)[0] ?? '');

/** The device this map feature belongs to, by its token. */
export const trackedDeviceOf = (
  feature: MapFeature | undefined,
): string | undefined =>
  feature?.source === TRACKING_SOURCE
    ? tokenOfFeatureId(feature.id)
    : undefined;
