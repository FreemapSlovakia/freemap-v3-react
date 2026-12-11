import { useMapCenter } from '@features/map/hooks/useMapCenter.js';
import type { LatLngLiteral } from 'leaflet';
import { type ReactElement, useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import { BearingLineHud } from './BearingLineHud.js';

type Props = {
  position: LatLngLiteral;
  /** The fix's age as an opacity; see `BearingLineHud`. */
  opacity: number;
};

/**
 * `BearingLineHud` on the Leaflet map. Not Leaflet layers: a layer would ride
 * every pane transform, sliding off the middle of the screen for the length of
 * each zoom animation and jittering a frame behind each pan.
 */
export function BearingLine({ position, opacity }: Props): ReactElement {
  // Measures in screen pixels off the live Leaflet view, which the React
  // Compiler cannot see change: memoizing these reads freezes the line at its
  // pre-pan position until the next fix arrives.
  'use no memo';

  const map = useMap();

  const center = useMapCenter();

  // A zoom animation transforms the map pane over ~250 ms while Leaflet already
  // reports the view it is animating *to* and suppresses `move` throughout, so
  // there is no honest place to put the far end of the line during it: the
  // computed one is where the dot will land, not where it currently is. The
  // line and its readout step out for the duration, leaving the crosshair,
  // which marks the screen and is right throughout. Panning needs none of this;
  // it fires `move` per frame.
  const [zooming, setZooming] = useState(false);

  useEffect(() => {
    const startZoom = () => setZooming(true);

    const endZoom = () => setZooming(false);

    // Only animated zooms fire `zoomanim`; the rest never set the flag.
    map.on('zoomanim', startZoom);

    map.on('zoomend', endZoom);

    return () => {
      map.off('zoomanim', startZoom);

      map.off('zoomend', endZoom);
    };
  }, [map]);

  return (
    <BearingLineHud
      container={map.getContainer()}
      size={map.getSize()}
      positionPoint={map.latLngToContainerPoint(position)}
      position={{ lat: position.lat, lon: position.lng }}
      center={{ lat: center.lat, lon: center.lng }}
      opacity={opacity}
      hideLine={zooming}
    />
  );
}
