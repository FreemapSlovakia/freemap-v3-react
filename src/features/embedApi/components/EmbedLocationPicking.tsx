import { setEmbedPick } from '@app/store/actions.js';
import { useMapClick } from '@features/map/useMapClick.js';
import type { LatLon } from '@shared/types/common.js';
import { useDispatch } from 'react-redux';
import { answerEmbedPick } from '../embedPick.js';

export function pickEmbedLocation(at: LatLon) {
  answerEmbedPick({ lat: at.lat, lon: at.lon });

  return setEmbedPick(null);
}

/** Takes the map's click while the embedding page waits for a location. */
export default function EmbedLocationPicking(): null {
  const dispatch = useDispatch();

  useMapClick(({ at }) => {
    dispatch(pickEmbedLocation(at));
  });

  return null;
}
