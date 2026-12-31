import { deleteFeature } from '@app/store/actions.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { distanceTo, metersPerPixel } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { nearestOnSegments } from '@shared/nearestOnSegments.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { Position } from 'geojson';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import {
  FaMapMarkerAlt,
  FaRegPlayCircle,
  FaRegStopCircle,
  FaTrash,
} from 'react-icons/fa';
import { TbArrowsJoin } from 'react-icons/tb';
import { useDispatch } from 'react-redux';
import { useConfirmJoin } from '../hooks/useConfirmJoin.js';
import { useDrawnPart } from '../hooks/useDrawnPart.js';
import { type Join, joinableAt, nearerLineEnd } from '../joinTracks.js';
import {
  dataViewerDrawAppend,
  dataViewerDrawStop,
  dataViewerInsertVertex,
  dataViewerJoinTracks,
} from '../model/actions.js';
import {
  loadedFeatureOf,
  placeForPointOf,
} from '../model/dataViewerFeatures.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';
import { editableParts } from '../vertexEditing.js';
import {
  lineReachPx,
  VERTEX_REACH_PX,
  vertexOfHandle,
} from '../vertexHandle.js';

type Props = {
  /** Unwrapped, on the world copy the line is drawn on. */
  at: LatLon;
  /** The feature the menu was opened on. */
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

  const confirmJoin = useConfirmJoin();

  const drawn = useDrawnPart();

  const zoom = useAppSelector((state) => state.map.zoom);

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  if (!drawn || !features) {
    return null;
  }

  const vertex = vertexOfHandle(feature);

  // A line may meet itself, but a polygon's outline must not.
  const place = drawn.ring ? placeForPointOf(drawn.index, feature, at) : at;

  const vertexGeometry = vertex && features[vertex.index]?.geometry;

  const position = (
    vertexGeometry &&
    editableParts(vertexGeometry)?.[vertex.part]?.[vertex.vertex]
  )?.slice(0, 2) ?? [place.lon, place.lat];

  const extendable = drawn.extends(position);

  // Of a single vertex there is no line to join yet.
  const joined =
    drawn.vertices.length >= drawn.needed
      ? joinableAt(features, drawn.index, loadedFeatureOf(feature), at)
      : undefined;

  // A ring's closing side too, a point of which comes last.
  const sides =
    drawn.ring && drawn.vertices.length > 2
      ? [...drawn.vertices, drawn.vertices[0]!]
      : drawn.vertices;

  const spot = vertex ? null : nearestOnSegments([sides], at);

  const within = ([lon, lat]: Position, px: number) =>
    distanceTo(at, { lat: lat!, lon: lon! }) <=
    px * metersPerPixel(zoom, at.lat);

  // By distance: an area is under the pointer anywhere inside it, and a line of
  // many vertices shows no handles.
  const onLine =
    spot &&
    within(spot.insert, lineReachPx(drawn.width)) &&
    !drawn.vertices.some((position) => within(position, VERTEX_REACH_PX));

  const add = () => {
    if (extendable) {
      dispatch(dataViewerDrawAppend(position));

      dispatch(drawingMeasure({}));
    }
  };

  return (
    <>
      {onLine && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'insertHere']);

            dispatch(
              dataViewerInsertVertex({
                index: drawn.index,
                part: drawn.part,
                vertex: spot.pointIndex,
                position: spot.insert,
              }),
            );

            dispatch(drawingMeasure({}));

            onAct();
          }}
        >
          <FaMapMarkerAlt />
          <MenuLabel>
            <Text m={dm} k="drawMenu.insertPoint" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {extendable && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            add();

            onAct();
          }}
        >
          <FaRegPlayCircle />
          <MenuLabel>
            <Text
              m={dm}
              k={drawn.ring ? 'drawMenu.continueArea' : 'drawMenu.continueLine'}
            />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {joined && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            const join: Join = {
              target: drawn.index,
              other: joined.other,
              mode: 'line',
              ends: {
                a: 'end',
                b: nearerLineEnd(joined.line, [at.lon, at.lat]),
              },
            };

            confirmJoin(join, () => {
              trackMatomo(['trackEvent', 'Drawing', 'joinHere', 'drawn']);

              // Ended first: the join renumbers the features.
              dispatch(dataViewerDrawStop());

              dispatch(dataViewerJoinTracks(join));
            });

            onAct();
          }}
        >
          <TbArrowsJoin />
          <MenuLabel>
            <Text m={dm} k="drawMenu.join" />
          </MenuLabel>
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
