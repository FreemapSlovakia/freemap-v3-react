import { convertToDrawing } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { useSimplifyPrompt } from '@shared/simplifyDialog.js';
import { useDispatch, useStore } from 'react-redux';
import { plannedRouteLines } from '../model/routeGeometry.js';

/** Converts the route or isochrones shown, asking how far to simplify them. */
export function useRouteToDrawing(): () => Promise<void> {
  const dispatch = useDispatch();

  const store = useStore<RootState>();

  const askSimplification = useSimplifyPrompt();

  return async () => {
    const { isochrones, alternatives, activeAlternativeIndex } =
      store.getState().routePlanner;

    const tolerance = await askSimplification({
      lines: plannedRouteLines(
        isochrones,
        alternatives[activeAlternativeIndex],
      ),
    });

    if (tolerance !== null) {
      dispatch(convertToDrawing({ type: 'planned-route', tolerance }));
    }
  };
}
