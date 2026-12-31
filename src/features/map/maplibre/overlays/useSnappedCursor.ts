import { snappingSelector } from '@app/store/selectors.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { canHover } from '@shared/platform.js';
import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import type { MapMouseEvent } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import type { SnapRules } from '../../clickSnap.js';
import { isClickThrough, isSnapping } from '../../clickThrough.js';
import type { Point } from '../../mapController.js';
import { isMapDragging } from './dragState.js';
import { hitsInteractiveOverlay, snapAt } from './overlayInteraction.js';

type Cursor = {
  at: LatLon;
  snapped: boolean;
  /** Whether the click would go to a feature instead, or a drag is on. */
  taken: boolean;
};

/**
 * Where a click under the mouse would put a point while `enabled`, snapped by
 * the rules, and whether Ctrl or Cmd is held, which inverts the snapping's toggle.
 */
export function useSnappedCursor(
  enabled: boolean,
  rules: SnapRules,
): {
  at: LatLon | undefined;
  snapped: boolean;
  through: boolean;
  /** Whether Shift is held. */
  shift: boolean;
  /** Whether a feature takes the click, or is dragged. */
  taken: boolean;
  /** Forgets the place until the mouse moves. */
  clear: () => void;
} {
  const map = useMap().current?.getMap();

  const snapping = useAppSelector(snappingSelector);

  const [cursor, setCursor] = useState<Cursor>();

  const [through, setThrough] = useState(false);

  const [shift, setShift] = useState(false);

  const optionsRef = useRef({ snapping, rules });

  useEffect(() => {
    optionsRef.current = { snapping, rules };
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

      const {
        snapping,
        rules: { skip, own, canSnapTo },
      } = optionsRef.current;

      // Then nothing is put.
      const taken =
        isMapDragging() ||
        (!isClickThrough(keys) &&
          hitsInteractiveOverlay(map, [last.x, last.y]));

      const snap =
        !isSnapping(snapping, keys) || map.isMoving() || taken
          ? undefined
          : snapAt(map, last, skip, own);

      const snapped = snap !== undefined && (canSnapTo?.(snap) ?? true);

      setCursor({ at: snapped ? snap : { lat, lon: lng }, snapped, taken });
    };

    const setKeys = ({
      ctrlKey,
      metaKey,
      shiftKey,
    }: MouseEvent | KeyboardEvent) => {
      keys = { ctrlKey, metaKey };

      setShift(shiftKey);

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

  return {
    at: cursor?.at,
    snapped: cursor?.snapped ?? false,
    through,
    shift,
    taken: cursor?.taken ?? false,
    clear: () => setCursor(undefined),
  };
}
