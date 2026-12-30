import type { MapFeature } from '@features/map/mapController.js';
import { OpenInExternalAppDropdownItems } from '@features/openInExternalApp/components/OpenInExternalAppMenuItems.js';
import { SEARCH_SOURCE } from '@features/search/model/searchFeatures.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { LatLon } from '@shared/types/common.js';
import { stringifyFeatureId } from '@shared/types/featureId.js';
import type { ReactElement } from 'react';
import { OBJECTS_SOURCE } from '../model/objectFeatures.js';
import { objectToSearchResult } from '../model/objectToSearchResult.js';
import { useOsmElementItems } from './useOsmElementItems.js';

type Props = {
  at: LatLon;
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** "Open in…" of the map's context menu: the OSM element there, then the place. */
export function OpenHereItems({ at, feature, onAct }: Props): ReactElement {
  const zoom = useAppSelector((state) => state.map.zoom);

  const object = useAppSelector((state) =>
    feature?.source === OBJECTS_SOURCE
      ? state.objects.objects.find(
          ({ id }) => stringifyFeatureId(id) === feature.id,
        )
      : undefined,
  );

  const result = useAppSelector((state) =>
    feature?.source === SEARCH_SOURCE
      ? state.search.selectedResults.find(
          ({ id }) => stringifyFeatureId(id) === feature.id,
        )
      : undefined,
  );

  const { element, items } = useOsmElementItems(
    object ? objectToSearchResult(object) : (result ?? null),
    { onAct },
  );

  return (
    <OpenInExternalAppDropdownItems
      {...at}
      zoom={zoom}
      includePoint
      copy={false}
      share={false}
      // They would open the place, not the element.
      editors={!element}
    >
      {items}
    </OpenInExternalAppDropdownItems>
  );
}
