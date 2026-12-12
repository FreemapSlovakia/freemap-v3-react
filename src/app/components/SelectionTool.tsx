import { useMapClick } from '@features/map/useMapClick.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDispatch } from 'react-redux';
import { selectFeature } from '../store/actions.js';

export function SelectionTool(): null {
  const dispatch = useDispatch();

  // Transforming a feature ends by its toolbar alone.
  const selectionActive = useAppSelector(
    (state) => Boolean(state.main.selection) && !state.trackViewer.transforming,
  );

  useMapClick(() => {
    if (!window.preventMapClick) {
      dispatch(selectFeature(null));
    }
  }, selectionActive);

  return null;
}
