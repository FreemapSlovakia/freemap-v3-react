import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { Feature } from 'geojson';
import { useDispatch } from 'react-redux';
import { isMovable } from '../featureEditing.js';
import {
  dataViewerAddFeatures,
  dataViewerSetTransforming,
} from '../model/actions.js';
import { mercatorPerPixel, transformFeature } from '../transformFeature.js';

// How far from the original a duplicate lands, right and down.
const DUPLICATE_SHIFT_PX = 24;

/** Adds a copy of the feature beside it, selected and, where it can be, moved. */
export function useDuplicateFeature(): (feature: Feature) => void {
  const dispatch = useDispatch();

  const zoom = useAppSelector((state) => state.map.zoom);

  return (feature) => {
    const shift = DUPLICATE_SHIFT_PX * mercatorPerPixel(zoom);

    // Without the original's id, which two features must not share.
    const { id: _id, ...copy } = transformFeature(feature, [
      1,
      0,
      0,
      1,
      shift,
      -shift,
    ]);

    dispatch(dataViewerAddFeatures({ features: [copy], select: true }));

    // Most copies are wanted somewhere else.
    if (!window.fmEmbedded && isMovable(feature.geometry)) {
      dispatch(dataViewerSetTransforming('move'));
    }

    trackMatomo([
      'trackEvent',
      'DataViewer',
      'duplicate',
      feature.geometry.type,
    ]);
  };
}
