import { useSwing } from '@features/map/maplibre/overlays/swing.js';
import { beamSvg } from '@shared/beamIcon.js';
import { PickMarker } from '@shared/components/PickMarker.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { LatLon } from '@shared/types/common.js';
import { Marker } from '@vis.gl/react-maplibre';
import { type ReactElement, useState } from 'react';
import { FaCamera } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import {
  gallerySetPickingAzimuth,
  gallerySetPickingPosition,
} from '../model/actions.js';

// The 90° sector the gallery draws a photo's direction with.
const VIEW_BEAM = {
  halfAngle: 45,
  size: 240,
  radius: 110,
  color: '#3388ff',
  innerStop: 0.1,
  innerOpacity: 0.6,
  gradientId: 'fm-gallery-picking-beam',
};

// Grabbed and swung to aim, as the panorama's wedge.
const VIEW_SVG = {
  __html: beamSvg(
    VIEW_BEAM,
    ' class="fm-beam-grab" style="pointer-events:all;cursor:grab"',
  ),
};

export function GalleryPositionPicking(): ReactElement {
  const dispatch = useDispatch();

  const position = useAppSelector((state) => state.gallery.pickingPosition);

  const azimuth = useAppSelector((state) => state.gallery.pickingAzimuth);

  // The store learns the pin's place only on drop; the beam follows the drag.
  const [dragged, setDragged] = useState<LatLon | null>(null);

  const apex = dragged ?? position;

  // Where a swing has the beam; the store hears only the release.
  const [swungTo, setSwungTo] = useState<number | null>(null);

  const swingRef = useSwing({
    from: apex,
    onMove: setSwungTo,
    onEnd: (to) => {
      setSwungTo(null);

      if (to !== null) {
        dispatch(gallerySetPickingAzimuth(Math.round(to) % 360));
      }
    },
  });

  const shown = apex !== null && azimuth !== null;

  return (
    <>
      {shown && (
        <Marker
          longitude={apex.lon}
          latitude={apex.lat}
          rotationAlignment="map"
          pitchAlignment="map"
          style={{ pointerEvents: 'none' }}
        >
          <div
            ref={swingRef}
            style={{
              transform: `rotate(${(swungTo ?? azimuth).toFixed(1)}deg)`,
            }}
            dangerouslySetInnerHTML={VIEW_SVG}
          />
        </Marker>
      )}

      <PickMarker
        position={position}
        pickAction={gallerySetPickingPosition}
        faIcon={<FaCamera />}
        onDrag={setDragged}
      />
    </>
  );
}
