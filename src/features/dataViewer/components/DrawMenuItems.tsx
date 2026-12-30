import { deleteFeature } from '@app/store/actions.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { ClickKbd } from '@shared/components/ClickKbd.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaMapMarkerAlt, FaRegStopCircle, FaTrash } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useDrawnPart, useVertexPosition } from '../hooks/useDrawnPart.js';
import { dataViewerDrawAppend, dataViewerDrawStop } from '../model/actions.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';
import { vertexOfHandle } from '../vertexHandle.js';

type Props = {
  /** Unwrapped, on the world copy the line is drawn on. */
  at: LatLon;
  /** The feature the menu was opened on; only a vertex's handle counts. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers while a line or an area is being drawn. */
export function DrawMenuItems({
  at,
  feature,
  onAct,
}: Props): ReactElement | null {
  const dm = useDataViewerMessages();

  const dispatch = useDispatch();

  const drawn = useDrawnPart();

  const vertexPosition = useVertexPosition();

  if (!drawn) {
    return null;
  }

  const vertex = vertexOfHandle(feature);

  const position = vertexPosition(feature) ?? [at.lon, at.lat];

  const extendable = drawn.extends(position);

  const add = () => {
    if (extendable) {
      dispatch(dataViewerDrawAppend(position));

      dispatch(drawingMeasure({}));
    }
  };

  return (
    <>
      {extendable && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            add();

            onAct();
          }}
        >
          <FaMapMarkerAlt />
          <MenuLabel>
            <Text m={dm} k="drawMenu.addPoint" />
          </MenuLabel>
          {vertex && (
            <MenuGutter>
              <ClickKbd ctrl />
            </MenuGutter>
          )}
        </Dropdown.Item>
      )}

      {/* Ended any shorter, it would go. */}
      {drawn.vertices.length + (extendable ? 1 : 0) >= drawn.needed && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'endHere']);

            add();

            dispatch(dataViewerDrawStop());

            onAct();
          }}
        >
          <FaRegStopCircle />
          <MenuLabel>
            <Text
              m={dm}
              k={drawn.ring ? 'drawMenu.endArea' : 'drawMenu.endLine'}
            />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {vertex && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            const { index, part, vertex: at } = vertex;

            dispatch(
              deleteFeature({ type: 'vertex', id: index, part, vertex: at }),
            );

            // The deletion closes the area's panel.
            dispatch(drawingMeasure({}));

            onAct();
          }}
        >
          <FaTrash />
          <MenuLabel>
            <Text m={dm} k="drawMenu.deletePoint" />
          </MenuLabel>
        </Dropdown.Item>
      )}
    </>
  );
}
