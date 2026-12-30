import { Text } from '@features/l10n/Text.js';
import {
  getIdElementUrl,
  getOsmElementUrl,
} from '@features/openInExternalApp/externalUrlUtils.js';
import { josmRemote } from '@features/openInExternalApp/josmRemote.js';
import { useOpenInExternalAppMessages } from '@features/openInExternalApp/translations/useOpenInExternalAppMessages.js';
import type { SearchResult } from '@features/search/model/actions.js';
import {
  getGenericNameFromOsmElement,
  getNameFromOsmElement,
} from '@osm/osmNameResolver.js';
import { Chord } from '@shared/components/Chord.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { OnlineOnlyItem } from '@shared/components/OnlineOnlyItem.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useEffectiveChosenLanguage } from '@shared/hooks/useEffectiveChosenLanguage.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import {
  type OsmFeatureId,
  OsmFeatureIdSchema,
} from '@shared/types/featureId.js';
import type { ReactNode } from 'react';
import { Dropdown } from 'react-bootstrap';
import { useDispatch } from 'react-redux';
import { useObjectsMessages } from '../translations/useObjectsMessages.js';

type Options = {
  /** Show the chords, which act on the selected feature. */
  keys?: boolean;
  /** Run after an item that isn't a link. */
  onAct?: () => void;
};

/**
 * The entries opening an OSM element itself — its page and history on osm.org,
 * the editors — for a menu's "Open in…" section.
 */
export function useOsmElementItems(
  result: SearchResult | null,
  { keys = false, onAct }: Options = {},
): {
  displayName: string | undefined;
  /** Undefined where the feature isn't an OSM element. */
  element: OsmFeatureId | undefined;
  items: ReactNode;
  editInJosm: () => void;
} {
  const om = useObjectsMessages();

  const oeam = useOpenInExternalAppMessages();

  const dispatch = useDispatch();

  const language = useAppSelector((state) => state.l10n.language);

  const tagLanguage = useEffectiveChosenLanguage();

  const displayName = !result
    ? undefined
    : result.displayName ||
      getNameFromOsmElement(result.geojson.properties ?? {}, language);

  const parsedId = result ? OsmFeatureIdSchema.safeParse(result.id) : null;

  const element = parsedId?.success ? parsedId.data : undefined;

  // The kind of thing it is names the layer, and is resolved on the click: an
  // objects refresh replaces the result on every pan, so resolving it with the
  // selection would reload the tag mapping that often for a menu never opened.
  const editInJosm = () => {
    if (!element) {
      return;
    }

    trackMatomo(['trackEvent', 'Share', 'openExternal', 'josm']);

    (result?.genericName
      ? Promise.resolve(result.genericName)
      : getGenericNameFromOsmElement(
          result?.geojson.properties ?? {},
          element.elementType,
          tagLanguage,
        )
    )
      .catch(() => undefined)
      .then((genericName) => {
        josmRemote(dispatch, 'load_object', {
          new_layer: 'true',
          relation_members: 'true',
          objects:
            { node: 'n', way: 'w', relation: 'r' }[element.elementType] +
            element.id,
          layer_name:
            [genericName, displayName && `"${displayName}"`]
              .filter(Boolean)
              .join(' ') || 'Freemap',
        });
      });
  };

  // The element's own entries, which the "Open in…" section carries above the
  // targets that only know the position.
  const items = !element ? null : (
    <>
      <OnlineOnlyItem
        href={getOsmElementUrl(element)}
        target="_blank"
        eventKey="url"
      >
        <MenuLabel>
          <Text m={om} k="openInOsm" />
        </MenuLabel>
        {keys && (
          <MenuGutter>
            <Chord external="osm.org" />
          </MenuGutter>
        )}
      </OnlineOnlyItem>

      <OnlineOnlyItem
        href={getOsmElementUrl(element, true)}
        target="_blank"
        eventKey="url"
      >
        <MenuLabel>
          <Text m={om} k="osmHistory" />
        </MenuLabel>
      </OnlineOnlyItem>

      {!window.fmEmbedded && (
        <>
          <Dropdown.Item
            as="button"
            onClick={() => {
              editInJosm();

              onAct?.();
            }}
          >
            <MenuLabel>
              <Text m={oeam} k="josm" />
            </MenuLabel>
            {keys && (
              <MenuGutter>
                <Chord external="josm" />
              </MenuGutter>
            )}
          </Dropdown.Item>

          <OnlineOnlyItem
            href={getIdElementUrl(element)}
            target="_blank"
            eventKey="url"
          >
            <MenuLabel>
              <Text m={oeam} k="id" />
            </MenuLabel>
            {keys && (
              <MenuGutter>
                <Chord external="osm.org/id" />
              </MenuGutter>
            )}
          </OnlineOnlyItem>
        </>
      )}
    </>
  );

  return { displayName, element, items, editInJosm };
}
