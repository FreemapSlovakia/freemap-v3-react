import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useCallback } from 'react';
import { useMapEvent } from 'react-leaflet';
import { useDispatch } from 'react-redux';
import { selectFeature } from '../store/actions.js';

export function SelectionTool(): null {
  const dispatch = useDispatch();

  // Transforming a feature ends by its toolbar alone.
  const selectionActive = useAppSelector(
    (state) => Boolean(state.main.selection) && !state.trackViewer.transforming,
  );

  useMapEvent(
    'click',
    useCallback(() => {
      if (!window.preventMapClick && selectionActive) {
        dispatch(selectFeature(null));
      }
    }, [dispatch, selectionActive]),
  );

  return null;
}
