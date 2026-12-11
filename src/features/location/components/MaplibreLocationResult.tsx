import { ensureSvgImage } from '@features/map/maplibre/overlays/rasterizeSvg.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { beamSvg } from '@shared/beamIcon.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { useFixOpacity } from '../hooks/useFixOpacity.js';
import { useHeading } from '../hooks/useHeading.js';
import {
  CIRCLE_FILL_OPACITY,
  clampSpread,
  headingBeamOptions,
  LOCATION_COLOR,
} from '../locationLook.js';
import { locationFeatures } from '../model/locationFeatures.js';
import { MaplibreBearingLine } from './MaplibreBearingLine.js';

/** `LocationResult` on the MapLibre map. */
export function MaplibreLocationResult(): ReactElement | null {
  const map = useMap().current?.getMap();

  const gpsLocation = useAppSelector((state) => state.location.location);

  const heading = useHeading();

  const showBearingLine = useAppSelector(
    (state) => state.locationSettings.showBearingLine,
  );

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  const opacity = useFixOpacity(gpsLocation?.at ?? null) * featuresOpacity;

  useTerrainRestyle('fm-location', String(opacity));

  // 5° steps bound the number of beam images the map ever holds.
  const spread =
    heading === null ? null : clampSpread(Math.round(heading.spread / 5) * 5);

  // The wedge's image, one per width; its angle is the layer's rotation.
  const [beamImage, setBeamImage] = useState<string>();

  useEffect(() => {
    if (!map || spread === null) {
      return;
    }

    let current = true;

    const options = headingBeamOptions(spread);

    const id = `fm-heading-beam:${spread}`;

    void ensureSvgImage(
      map,
      id,
      beamSvg(options),
      options.size,
      options.size,
    ).then(() => {
      if (current) {
        setBeamImage(id);
      }
    });

    return () => {
      current = false;
    };
  }, [map, spread]);

  const data = useMemo(
    () => gpsLocation && locationFeatures(gpsLocation),
    [gpsLocation],
  );

  if (!gpsLocation || !data) {
    return null;
  }

  return (
    <>
      <Source id="fm-location" type="geojson" data={data}>
        {/* `accuracy` is already the radius of the 95%-confidence circle. It
            stays put as the fix ages; only the opacity says "old". */}
        <Layer
          id="fm-location/accuracy"
          type="fill"
          beforeId={SLOTS.lines}
          filter={['==', ['get', 'kind'], 'accuracy']}
          paint={{
            'fill-color': LOCATION_COLOR,
            'fill-opacity': CIRCLE_FILL_OPACITY * opacity,
          }}
        />

        {/* Lying on the ground and turned with it: the heading is a bearing,
            so it keeps pointing the same way as the map rotates or tilts. */}
        {heading && beamImage && (
          <Layer
            id="fm-location/beam"
            type="symbol"
            beforeId={SLOTS.points}
            filter={['==', ['get', 'kind'], 'position']}
            layout={{
              'icon-image': beamImage,
              'icon-rotate': heading.value,
              'icon-rotation-alignment': 'map',
              'icon-pitch-alignment': 'map',
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
            }}
            paint={{ 'icon-opacity': opacity }}
          />
        )}

        {/* A dot rather than a crosshair: a measured position, where the
            bearing line's crosshair says "aim here". */}
        <Layer
          id="fm-location/dot"
          type="circle"
          beforeId={SLOTS.points}
          filter={['==', ['get', 'kind'], 'position']}
          paint={{
            'circle-radius': 5.5,
            'circle-color': LOCATION_COLOR,
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#fff',
            'circle-opacity': opacity,
            'circle-stroke-opacity': opacity,
            // Its size on screen, as the markers keep theirs.
            'circle-pitch-scale': 'viewport',
          }}
        />
      </Source>

      {showBearingLine && (
        <MaplibreBearingLine position={gpsLocation} opacity={opacity} />
      )}
    </>
  );
}
