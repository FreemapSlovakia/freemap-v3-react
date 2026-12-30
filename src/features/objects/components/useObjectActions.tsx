import { type ExternalTarget, openInExternalApp } from '@app/store/actions.js';
import { OpenInExternalTargetItems } from '@features/openInExternalApp/components/OpenInExternalAppMenuItems.js';
import {
  getIdElementUrl,
  getOsmElementUrl,
} from '@features/openInExternalApp/externalUrlUtils.js';
import { useSelectionOpener } from '@features/openInExternalApp/selectionOpener.js';
import type { SearchResult } from '@features/search/model/actions.js';
import { resultCoords } from '@features/search/model/resultUtils.js';
import type { SelectCallback } from '@restart/ui/types';
import { LocationActionItems } from '@shared/components/LocationActionItems.js';
import {
  ActionDivider,
  ActionItems,
} from '@shared/components/ResponsiveActions.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { EventKey } from '@shared/hooks/useMenuHandler.js';
import { afterPrefix } from '@shared/types/typeUtils.js';
import type { ReactNode } from 'react';
import { useDispatch } from 'react-redux';
import { useOsmElementItems } from './useOsmElementItems.js';

type Props = {
  /** The selected feature, or `null` where nothing is selected. */
  result: SearchResult | null;
  /**
   * Whether the `j` chords open it; off for a panel still showing a feature no
   * longer selected, as it slides out or while the next one loads.
   */
  bindKeys?: boolean;
};

/**
 * What can be done with a selected OSM feature: everything the map's context
 * menu does with the place it stands at, and opening it elsewhere — its page on
 * osm.org, JOSM, the other maps.
 *
 * A panel spreads `placeActions` into its ⋮ menu and gives `openInItems` a
 * menu of their own (`OpenInMenu`). `onSelect` goes on both — the external-app
 * items act through their `eventKey`.
 */
export function useObjectActions({ result, bindKeys = true }: Props): {
  placeActions: ReactNode[];
  openInItems: ReactNode;
  onSelect: SelectCallback;
} {
  const dispatch = useDispatch();

  const zoom = useAppSelector((state) => state.map.zoom);

  // Cached by the compiler: walking a whole boundary relation's geometry is not
  // something to do on every zoom step.
  const coords = result ? resultCoords(result) : null;

  const { displayName, element, items, editInJosm } = useOsmElementItems(
    result,
    { keys: true },
  );

  const open = (where: ExternalTarget) => {
    // Reached only by a chord: the menu's JOSM entry calls this directly.
    if (where === 'josm' && element) {
      editInJosm();

      return;
    }

    if (coords) {
      dispatch(
        openInExternalApp({
          where,
          ...coords,
          zoom,
          includePoint: true,
          pointTitle: displayName,
          osmObject: element && {
            url: getOsmElementUrl(element),
            idUrl: getIdElementUrl(element),
          },
        }),
      );
    }
  };

  // Without a position nothing but JOSM could open, so the map's view keeps the chords.
  useSelectionOpener(coords && bindKeys ? open : null);

  const placed = coords && !window.fmEmbedded;

  const placeActions: ReactNode[] = placed
    ? [
        <ActionDivider key="place-divider" />,

        <ActionItems key="location">
          <LocationActionItems {...coords} pointTitle={displayName} />
        </ActionItems>,
      ]
    : [];

  // Without a place to act at — a hit that came without geometry — the
  // element's own entries are all the section holds.
  const openInItems = placed ? (
    <OpenInExternalTargetItems
      lat={coords.lat}
      lon={coords.lon}
      zoom={zoom}
      includePoint
      // The editors here open the element itself; the list's own open
      // whatever is at the position, which is not the same thing.
      editors={false}
      showKbdShortcut
    >
      {items}
    </OpenInExternalTargetItems>
  ) : (
    items
  );

  return {
    placeActions,

    openInItems,

    onSelect: (eventKey) => {
      const where =
        eventKey === null
          ? undefined
          : afterPrefix(eventKey as EventKey, 'open-');

      if (where !== undefined) {
        open(where);
      }
    },
  };
}
