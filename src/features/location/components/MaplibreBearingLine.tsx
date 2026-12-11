import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import { type ReactElement, useEffect, useState } from 'react';
import { BearingLineHud } from './BearingLineHud.js';

type Props = {
  position: LatLon;
  /** The fix's age as an opacity; see `BearingLineHud`. */
  opacity: number;
};

/**
 * `BearingLineHud` on the MapLibre map, measured on every frame of a move:
 * MapLibre reports each frame's view as it draws it, zooms included.
 */
export function MaplibreBearingLine({
  position,
  opacity,
}: Props): ReactElement | null {
  // Measures off the live map, which the React Compiler cannot see change.
  'use no memo';

  const map = useMap().current?.getMap();

  const [, setFrame] = useState(0);

  useEffect(() => {
    if (!map) {
      return;
    }

    const redraw = () => setFrame((frame) => frame + 1);

    map.on('move', redraw);

    map.on('resize', redraw);

    return () => {
      map.off('move', redraw);

      map.off('resize', redraw);
    };
  }, [map]);

  if (!map) {
    return null;
  }

  const container = map.getContainer();

  const center = map.getCenter().wrap();

  return (
    <BearingLineHud
      container={container}
      size={{ x: container.clientWidth, y: container.clientHeight }}
      positionPoint={map.project([position.lon, position.lat])}
      position={position}
      center={{ lat: center.lat, lon: center.lng }}
      opacity={opacity}
    />
  );
}
