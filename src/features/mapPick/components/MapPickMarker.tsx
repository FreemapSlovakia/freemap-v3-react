import {
  PickMarker,
  type PickMarkerLook,
} from '@shared/components/PickMarker.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { mapPickSetPosition } from '../model/actions.js';
import { useClearMapPickOnLeave } from '../useClearMapPickOnLeave.js';

/** {@link PickMarker} over the shared `mapPick` slice. */
export function MapPickMarker(props: PickMarkerLook): ReactElement | null {
  const position = useAppSelector((state) => state.mapPick.position);

  useClearMapPickOnLeave();

  return (
    <PickMarker
      position={position}
      pickAction={mapPickSetPosition}
      {...props}
    />
  );
}
