import { snappingSelector } from '@app/store/selectors.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { canHover } from '@shared/platform.js';
import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import type { MapMouseEvent } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { isClickThrough, isSnapping } from '../../clickThrough.js';
import type { MapFeature, Point, SnapLines } from '../../mapController.js';
import { isMapDragging } from './dragState.js';
import { hitsInteractiveOverlay, snapAt } from './overlayInteraction.js';

type Cursor = {
  at: LatLon;
  /** Where a click would snap to, if anywhere. */
  snap: LatLon | undefined;
};

/**
 * Where a click under the mouse would put a point while `enabled`, snapped to
 * features but those `skip` takes and to the `own` lines, and whether Ctrl or Cmd
 * is held, which inverts the snapping's toggle.
 */
export function useSnappedCursor(
  enabled: boolean,
  skip: (feature: MapFeature) => boolean,
  /** Whether it may snap to this very place; anywhere unless given. */
  canSnapTo?: (at: LatLon) => boolean,
  own?: SnapLines,
): {
  at: LatLon | undefined;
  snapped: boolean;
  through: boolean;
  /** Forgets the place until the mouse moves. */
  clear: () => void;
} {
  const map = useMap().current?.getMap();

  const snapping = useAppSelector(snappingSelector);

  const [cursor, setCursor] = useState<Cursor>();

  const [through, setThrough] = useState(false);

  const optionsRef = useRef({ snapping, skip, canSnapTo, own });

  useEffect(() => {
    optionsRef.current = { snapping, skip, canSnapTo, own };
  });

  useEffect(() => {
    if (!map || !enabled) {
      return;
    }

    // The pointer's place on screen, while on the map.
    let last: Point | undefined;

    let keys = { ctrlKey: false, metaKey: false };

    const update = () => {
      if (!last) {
        setCursor(undefined);

        return;
      }

      const { lat, lng } = map.unproject([last.x, last.y]);

      const { snapping, skip, canSnapTo, own } = optionsRef.current;

      // Over a feature that takes the click, nothing is put.
      const snap =
        !isSnapping(snapping, keys) ||
        isMapDragging() ||
        map.isMoving() ||
        (!isClickThrough(keys) && hitsInteractiveOverlay(map, [last.x, last.y]))
          ? undefined
          : snapAt(map, last, skip, own);

      setCursor({
        at: { lat, lon: lng },
        snap: snap && (canSnapTo?.(snap) ?? true) ? snap : undefined,
      });
    };

    const setKeys = ({ ctrlKey, metaKey }: MouseEvent | KeyboardEvent) => {
      keys = { ctrlKey, metaKey };

      setThrough(isClickThrough(keys));
    };

    const onMove = ({ point, originalEvent }: MapMouseEvent) => {
      last = isEventOnMap(originalEvent) ? point : undefined;

      setKeys(originalEvent);

      update();
    };

    const onOut = () => {
      last = undefined;

      update();
    };

    const onKey = (e: KeyboardEvent) => {
      const was = isClickThrough(keys);

      setKeys(e);

      // Not on every key typed or repeated.
      if (last && isClickThrough(keys) !== was) {
        update();
      }
    };

    map.on('mousemove', onMove);

    map.on('mouseout', onOut);

    // A zoom moves the map under a resting pointer; a tap leaves none, though
    // the browser follows it with a `mousemove`.
    if (canHover()) {
      map.on('movestart', update);

      map.on('moveend', update);
    }

    window.addEventListener('keydown', onKey);

    window.addEventListener('keyup', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);

      window.removeEventListener('keyup', onKey);

      map.off('mousemove', onMove);

      map.off('mouseout', onOut);

      map.off('movestart', update);

      map.off('moveend', update);

      setCursor(undefined);
    };
  }, [map, enabled]);

  const snap = cursor?.snap;

  return {
    at: snap ?? cursor?.at,
    snapped: snap !== undefined,
    through,
    clear: () => setCursor(undefined),
  };
}
