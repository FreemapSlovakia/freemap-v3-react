import { openTool, selectFeature } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { changesetsInspect } from '@features/changesets/model/actions.js';
import {
  dataViewerCutHole,
  dataViewerSetSplitting,
} from '@features/dataViewer/model/actions.js';
import { gallerySetFilter } from '@features/gallery/model/actions.js';
import {
  mapFeatureSetHidden,
  mapFeatureSetOpacity,
  mapFeaturesUnhide,
  mapLayerSetupChange,
  mapSetFeaturesHidden,
  mapToggleLayer,
} from '@features/map/model/actions.js';
import { mapInitialState, mapReducer } from '@features/map/model/reducer.js';
import {
  routePlannerSetParams,
  routePlannerSetPickMode,
  routePlannerSwapEnds,
} from '@features/routePlanner/model/actions.js';
import type { UnknownAction } from '@reduxjs/toolkit';
import { expect, it, vi } from 'vitest';
import {
  featureOpacity,
  isFeatureHidden,
  MIN_FEATURE_OPACITY,
} from './featureOpacity.js';
import { featureShownBy } from './featureShownBy.js';
import { featureHiddenResetProcessor } from './model/featuresHiddenResetProcessor.js';
import {
  mapFeaturesSettingsInitialState,
  mapFeaturesSettingsReducer,
} from './model/settingsReducer.js';

const after = (...actions: UnknownAction[]) =>
  ({
    map: actions.reduce(mapReducer, { ...mapInitialState, layers: ['X', 'I'] }),
    mapFeaturesSettings: actions.reduce(
      mapFeaturesSettingsReducer,
      mapFeaturesSettingsInitialState,
    ),
  }) as unknown as RootState;

it('hides all at once and shows each as it was', () => {
  const set = [
    mapFeatureSetOpacity({ id: 'route', opacity: 0.4 }),
    mapLayerSetupChange({ type: 'I', setup: { opacity: 0.5 } }),
    mapFeatureSetHidden({ id: 'w', hidden: true }),
  ];

  const opacities = (state: RootState) =>
    (['route', 'I', 'w', 'data'] as const).map((id) =>
      featureOpacity(state, id),
    );

  expect(opacities(after(...set, mapSetFeaturesHidden(true)))).toEqual([
    0, 0, 0, 0,
  ]);

  expect(
    opacities(
      after(...set, mapSetFeaturesHidden(true), mapSetFeaturesHidden(false)),
    ),
  ).toEqual([0.4, 0.5, 0, 1]);
});

it('shows the features at all when one of them is shown', () => {
  const state = after(
    mapFeatureSetHidden({ id: 'w', hidden: true }),
    mapSetFeaturesHidden(true),
    mapFeatureSetHidden({ id: 'route', hidden: false }),
  );

  expect(isFeatureHidden(state, 'route')).toBe(false);

  expect(isFeatureHidden(state, 'w')).toBe(true);
});

it('draws photos no fainter than the least, whatever their setup', () => {
  const state = after(
    mapLayerSetupChange({ type: 'I', setup: { opacity: 0 } }),
  );

  expect(featureOpacity(state, 'I')).toBe(MIN_FEATURE_OPACITY);
});

it('shows a hidden feature the user starts working with, and no other', () => {
  const hiddenAfter = (action: UnknownAction) =>
    after(
      mapFeatureSetHidden({ id: 'route', hidden: true }),
      mapFeatureSetHidden({ id: 'A', hidden: true }),
      action,
    ).map.hiddenFeatures;

  expect(hiddenAfter(routePlannerSetPickMode('finish'))).toEqual(['A']);

  expect(hiddenAfter(openTool('route-planner'))).toEqual(['A']);

  expect(hiddenAfter(selectFeature({ type: 'event', id: 'x' }))).toEqual([
    'route',
  ]);

  expect(hiddenAfter(selectFeature({ type: 'route-point', id: 0 }))).toEqual([
    'A',
  ]);

  expect(hiddenAfter(routePlannerSetPickMode(null))).toEqual(['route', 'A']);

  expect(hiddenAfter(selectFeature(null))).toEqual(['route', 'A']);
});

it('shows a feature by a mode set on it, not by ending one', () => {
  expect(featureShownBy(dataViewerCutHole(0))).toBe('data');

  expect(featureShownBy(dataViewerCutHole(null))).toBeNull();

  expect(featureShownBy(dataViewerSetSplitting(true))).toBe('data');

  expect(featureShownBy(dataViewerSetSplitting(false))).toBeNull();

  expect(featureShownBy(changesetsInspect(1))).toBe('changesets');

  expect(featureShownBy(changesetsInspect(null))).toBeNull();
});

it('shows a layer asked for by name, and photos by their filter', () => {
  expect(featureShownBy(mapToggleLayer({ type: 'w', enable: true }))).toBe('w');

  expect(
    featureShownBy(mapToggleLayer({ type: 'w', enable: false })),
  ).toBeNull();

  expect(
    featureShownBy(mapToggleLayer({ type: 'X', enable: true })),
  ).toBeNull();

  expect(featureShownBy(gallerySetFilter({ userId: 1 }))).toBe('I');
});

it('shows the route by the planner, not by params put back from the URL', () => {
  expect(featureShownBy(routePlannerSwapEnds())).toBe('route');

  expect(
    featureShownBy(
      routePlannerSetParams({
        points: [],
        finishOnly: false,
        transportType: 'hiking',
      }),
    ),
  ).toBeNull();
});

it('shows a feature hidden on its own once it left the map', () => {
  const state = {
    map: { layers: ['X'], hiddenFeatures: ['route', 'w'] },
    routePlanner: { points: [{}, {}] },
  } as unknown as RootState;

  const dispatch = vi.fn();

  expect(featureHiddenResetProcessor.statePredicate?.(state)).toBe(true);

  featureHiddenResetProcessor.handle?.({
    action: { type: '', payload: undefined },
    prevState: state,
    getState: () => state,
    dispatch,
    toastError: vi.fn(),
  });

  expect(dispatch).toHaveBeenCalledExactlyOnceWith(mapFeaturesUnhide(['w']));
});
