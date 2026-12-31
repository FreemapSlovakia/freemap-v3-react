import { deleteFeature } from '@app/store/actions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuGroupHeader } from '@shared/components/MenuGroupHeader.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { featureIdsEqual } from '@shared/types/featureId.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaPencilAlt, FaThumbtack, FaTimes } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useResultToDrawing } from '../hooks/useResultToDrawing.js';
import { searchKeepResult } from '../model/actions.js';
import { hasGeometry } from '../model/resultUtils.js';
import { resultOf } from '../model/searchFeatures.js';

type Props = {
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers on a search or lookup result. */
export function ResultMenuItems({
  feature,
  onAct,
}: Props): ReactElement | null {
  const dispatch = useDispatch();

  const resultToDrawing = useResultToDrawing();

  const result = useAppSelector((state) =>
    resultOf(state.search.selectedResults, feature),
  );

  const kept = useAppSelector(
    ({ search: { previewId } }) =>
      !(previewId && result && featureIdsEqual(previewId, result.id)),
  );

  return result ? (
    <>
      <MenuGroupHeader>
        <Text k="mapCtxMenu.about.result" />
      </MenuGroupHeader>

      {!kept && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Search', 'keepHere']);

            dispatch(searchKeepResult(result.id));

            onAct();
          }}
        >
          <FaThumbtack />
          <MenuLabel>
            <Text k="search.keepOnMap" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {hasGeometry(result) && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Search', 'convertHere']);

            resultToDrawing(result);

            onAct();
          }}
        >
          <FaPencilAlt />
          <MenuLabel>
            <Text k="general.convertToDrawing" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      <Dropdown.Item
        as="button"
        onClick={() => {
          trackMatomo(['trackEvent', 'Search', 'removeHere']);

          dispatch(deleteFeature({ type: 'search', id: result.id }));

          onAct();
        }}
      >
        <FaTimes />
        <MenuLabel>
          <Text k="mapCtxMenu.removeFromMap" />
        </MenuLabel>
      </Dropdown.Item>

      <Dropdown.Divider />
    </>
  ) : null;
}
