import type { RootState } from '@app/store/store.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { StackedFeatureId } from './mapFeatureIds.js';

/** The faintest a feature is drawn; hiding it is a switch of its own. */
export const MIN_FEATURE_OPACITY = 0.2;

/**
 * A feature's own opacity, hidden or not. The photos' is a map's setup, which a
 * link may hold lower.
 */
export const ownFeatureOpacity = (
  state: RootState,
  id: StackedFeatureId,
): number =>
  Math.max(
    MIN_FEATURE_OPACITY,
    (id === 'I'
      ? state.map.layerSetups['I']?.opacity
      : state.mapFeaturesSettings.opacity[id]) ?? 1,
  );

/** Hidden on its own, or with all of them (⇧D). */
export const isFeatureHidden = (state: RootState, id: StackedFeatureId) =>
  state.map.featuresHidden || state.map.hiddenFeatures.includes(id);

/** What a feature is drawn at: 0 while hidden. */
export const featureOpacity = (
  state: RootState,
  id: StackedFeatureId,
): number => (isFeatureHidden(state, id) ? 0 : ownFeatureOpacity(state, id));

/** For what draws a feature; `Overlays` doesn't mount it while hidden. */
export const useFeatureOpacity = (id: StackedFeatureId) =>
  useAppSelector((state) => ownFeatureOpacity(state, id));

export const useFeatureShown = (id: StackedFeatureId) =>
  useAppSelector((state) => !isFeatureHidden(state, id));
