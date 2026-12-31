import { makeSlot } from '@shared/storeSlot.js';
import type { LatLon } from '@shared/types/common.js';
import { useEffect } from 'react';

const slot = makeSlot<{ place: LatLon | null }>(() => false);

/** Where the open context menu puts the next point, or null; unset if closed. */
export const useMenuPlace = (): LatLon | null | undefined =>
  slot.useValue()?.place;

/** Holds the preview of the next segment there while mounted. */
export function useHoldMenuPlace(place: LatLon | null): void {
  const { lat, lon } = place ?? {};

  useEffect(() => {
    slot.set({
      place: lat === undefined || lon === undefined ? null : { lat, lon },
    });

    return () => slot.set(null);
  }, [lat, lon]);
}
