import type { RootState } from '@app/store/store.js';
import type { ElevationProfilePoint } from '@features/elevationChart/model/reducer.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useEffect } from 'react';
import { useDispatch, useStore } from 'react-redux';
import { createSelector } from 'reselect';
import type { Alternative } from '../model/actions.js';
import { ensureRouteRenderGeojson } from '../model/ensureRouteRenderGeojson.js';
import {
  type RouteHeight,
  routeHeights,
  routeProfile,
} from '../model/routeProfile.js';

const NO_POINTS: ElevationProfilePoint[] = [];

const NO_HEIGHTS: RouteHeight[] = [];

const activeAlternativeSelector = ({
  routePlanner,
}: RootState): Alternative | undefined =>
  routePlanner.alternatives[routePlanner.activeAlternativeIndex];

const profileSelector = createSelector(
  [
    activeAlternativeSelector,
    (state: RootState) => state.routePlanner.renderGeojson,
    (state: RootState) => state.elevationSettings,
  ],
  (alternative, renderGeojson, settings) =>
    alternative
      ? routeProfile(alternative, renderGeojson, settings)
      : NO_POINTS,
);

const heightsSelector = createSelector(
  [activeAlternativeSelector, profileSelector],
  (alternative, profile) =>
    alternative ? routeHeights(alternative, profile) : NO_HEIGHTS,
);

// Several may want one route's line at once.
const loading = new WeakSet<Alternative>();

/** Has the active route's elevation loaded while `wanted`. */
function useLoadElevation(wanted: boolean): void {
  const dispatch = useDispatch();

  const store = useStore<RootState>();

  const alternative = useAppSelector(activeAlternativeSelector);

  const missing = useAppSelector(
    (state) => state.routePlanner.renderGeojson === null,
  );

  // The router's own figures stand meanwhile, and where it fails (offline).
  useEffect(() => {
    if (!wanted || !missing || !alternative || loading.has(alternative)) {
      return;
    }

    loading.add(alternative);

    ensureRouteRenderGeojson(store.getState, dispatch)
      .catch(() => undefined)
      .finally(() => loading.delete(alternative));
  }, [wanted, missing, alternative, store, dispatch]);
}

/** The active route's profile; empty while not `wanted`. */
export function useRouteProfile(wanted: boolean): ElevationProfilePoint[] {
  useLoadElevation(wanted);

  return useAppSelector((state) =>
    wanted ? profileSelector(state) : NO_POINTS,
  );
}

/** The active route's heights at its legs' ends; none while not `wanted`. */
export function useRouteHeights(wanted: boolean): RouteHeight[] {
  useLoadElevation(wanted);

  return useAppSelector((state) =>
    wanted ? heightsSelector(state) : NO_HEIGHTS,
  );
}
