import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { beamSvg } from '@shared/beamIcon.js';
import { circlePolygon } from '@shared/circlePolygon.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Marker, Source } from '@vis.gl/react-maplibre';
import { type ReactElement, useMemo } from 'react';
import { useFixOpacity } from '../hooks/useFixOpacity.js';
import { useHeading } from '../hooks/useHeading.js';
import {
  CIRCLE_FILL_OPACITY,
  clampSpread,
  headingBeamOptions,
  LOCATION_COLOR,
} from '../locationLook.js';
import { BearingLine } from './BearingLine.js';
import classes from './LocationResult.module.css';

export function LocationResult(): ReactElement | null {
  const gpsLocation = useAppSelector((state) => state.location.location);

  const heading = useHeading();

  const showBearingLine = useAppSelector(
    (state) => state.locationSettings.showBearingLine,
  );

  const featuresHidden = useAppSelector((state) => state.map.featuresHidden);

  const fixOpacity = useFixOpacity(gpsLocation?.at ?? null);

  const opacity = featuresHidden ? 0 : fixOpacity;

  useTerrainRestyle('fm-location', String(opacity));

  // In 5° steps, not to redraw the wedge for every change of the accuracy.
  const spread =
    heading === null ? null : clampSpread(Math.round(heading.spread / 5) * 5);

  const beamHtml = useMemo(
    () => ({
      __html: spread === null ? '' : beamSvg(headingBeamOptions(spread)),
    }),
    [spread],
  );

  // `accuracy` is already the radius of the 95%-confidence circle. It stays put
  // as the fix ages; only the opacity says "old".
  const accuracy = useMemo(
    () => gpsLocation && circlePolygon(gpsLocation, gpsLocation.accuracy),
    [gpsLocation],
  );

  if (!gpsLocation || !accuracy) {
    return null;
  }

  const at = { longitude: gpsLocation.lon, latitude: gpsLocation.lat };

  return (
    <>
      <Source id="fm-location" type="geojson" data={accuracy}>
        <Layer
          id="fm-location/accuracy"
          type="fill"
          beforeId={SLOTS.lines}
          paint={{
            'fill-color': LOCATION_COLOR,
            'fill-opacity': CIRCLE_FILL_OPACITY * opacity,
          }}
        />
      </Source>

      {/* Turned up to 10 times a second: an element, as a symbol layer would
          have every label on the map placed anew each time. Mounted even
          without a heading, so it stays under the dot. */}
      <Marker
        {...at}
        // Lies on the ground, keeping its bearing as the map turns or tilts.
        rotationAlignment="map"
        pitchAlignment="map"
        style={{ pointerEvents: 'none' }}
      >
        <div
          style={{
            transform: `rotate(${(heading?.value ?? 0).toFixed(1)}deg)`,
            opacity,
          }}
          dangerouslySetInnerHTML={beamHtml}
        />
      </Marker>

      <Marker {...at} style={{ pointerEvents: 'none' }}>
        <div
          className={classes['dot']}
          style={{ backgroundColor: LOCATION_COLOR, opacity }}
        />
      </Marker>

      {showBearingLine && (
        <BearingLine position={gpsLocation} opacity={opacity} />
      )}
    </>
  );
}
