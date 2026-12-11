import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { PointsOverlay } from '@features/map/maplibre/overlays/PointsOverlay.js';
import { useOsmMapping } from '@osm/useOsmMapping.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useEffectiveChosenLanguage } from '@shared/hooks/useEffectiveChosenLanguage.js';
import { useLabelsZoomedIn } from '@shared/hooks/useLabelsZoomedIn.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { stringifyFeatureId } from '@shared/types/featureId.js';
import { type ReactElement, useCallback, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { objectFeatures } from '../model/objectFeatures.js';

/** `ObjectsResult` on the MapLibre map. */
export function MaplibreObjectsResult(): ReactElement | null {
  const m = useMessages();

  const dispatch = useDispatch();

  const interactive = useAppSelector(selectingModeSelector);

  const objects = useAppSelector((state) => state.objects.objects);

  const language = useEffectiveChosenLanguage();

  const osmMapping = useOsmMapping(language);

  const selectedId = useAppSelector((state) =>
    state.main.selection?.type === 'objects'
      ? (state.main.selection.id ?? null)
      : null,
  );

  const markerType = useAppSelector(
    (state) => state.objectsSettings.selectedIcon,
  );

  const color = useAppSelector((state) => state.objectsSettings.color);

  const labelVisibility = useAppSelector(
    (state) => state.objectsSettings.labelVisibility,
  );

  const labelsZoomedIn = useLabelsZoomedIn(
    useAppSelector((state) => state.objectsSettings.labelMinZoom),
  );

  const nf = useNumberFormat({
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });

  const masl = m?.general.masl;

  const data = useMemo(
    () =>
      osmMapping &&
      objectFeatures(objects, {
        osmMapping,
        language,
        markerType,
        color,
        selectedId,
        labelVisibility,
        labelsZoomedIn,
        formatEle: (ele) => `${nf.format(ele)} ${masl}`,
      }),
    [
      objects,
      osmMapping,
      language,
      markerType,
      color,
      selectedId,
      labelVisibility,
      labelsZoomedIn,
      nf,
      masl,
    ],
  );

  const handleClick = useCallback(
    (id: string) => {
      const object = objects.find((o) => stringifyFeatureId(o.id) === id);

      if (object) {
        dispatch(selectFeature({ type: 'objects', id: object.id }));
      }
    },
    [objects, dispatch],
  );

  return data ? (
    <PointsOverlay
      id="fm-objects"
      data={data}
      interactive={interactive}
      onClick={handleClick}
    />
  ) : null;
}
