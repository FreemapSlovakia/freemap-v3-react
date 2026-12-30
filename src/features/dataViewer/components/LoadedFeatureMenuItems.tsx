import { deleteFeature, openTool, type Selection } from '@app/store/actions.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { useDrawingMessages } from '@features/drawing/translations/useDrawingMessages.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { metersPerPixel, nearLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { lineStyleFromProperties } from '@shared/styleFromProperties.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaObjectGroup, FaObjectUngroup, FaTrash } from 'react-icons/fa';
import { RiScissorsFill } from 'react-icons/ri';
import { useDispatch } from 'react-redux';
import { enclosingPolygon } from '../enclosingPolygon.js';
import {
  dataViewerDetachHole,
  dataViewerDrawStart,
  dataViewerExplodeTrack,
  dataViewerInsertVertex,
  dataViewerMakeHole,
  dataViewerSplitTrack,
} from '../model/actions.js';
import {
  loadedFeatureOf,
  parseFeatureId,
} from '../model/dataViewerFeatures.js';
import {
  type CutSpot,
  cutSpotAt,
  isBreakable,
  isCutVertex,
} from '../splitTrack.js';
import { isTrackLine } from '../trackSelection.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';
import { editableParts } from '../vertexEditing.js';
import { handleOf, lineReachPx, VERTEX_REACH_PX } from '../vertexHandle.js';

type Props = {
  at: LatLon;
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers on a drawn or imported feature. */
export function LoadedFeatureMenuItems({
  at,
  feature,
  onAct,
}: Props): ReactElement | null {
  const dm = useDataViewerMessages();

  const drm = useDrawingMessages();

  const dispatch = useDispatch();

  const zoom = useAppSelector((state) => state.map.zoom);

  const defaultWidth = useAppSelector(
    (state) => state.drawingSettings.style.width,
  );

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const handle = handleOf(feature);

  const index = handle?.index ?? loadedFeatureOf(feature);

  const loaded = index === undefined ? undefined : features?.[index];

  if (index === undefined || !loaded) {
    return null;
  }

  const { type } = loaded.geometry;

  const line = isTrackLine(loaded) ? loaded : undefined;

  const area = type === 'Polygon' || type === 'MultiPolygon';

  if (!line && !area && type !== 'Point') {
    return null;
  }

  const { geometry } = loaded;

  // Of the polygon's rings, the one the menu was opened on.
  const ring = handle?.part ?? (feature && parseFeatureId(feature.id).part);

  const hole = geometry.type === 'Polygon' && ring ? ring : undefined;

  const vertex = handle?.kind === 'v' ? handle : undefined;

  const vertices = vertex && editableParts(loaded.geometry)?.[vertex.part];

  const pixel = metersPerPixel(zoom, at.lat);

  const cut: CutSpot | null = !line
    ? null
    : vertex
      ? isCutVertex(line, vertex.part, vertex.vertex)
        ? { segmentIndex: vertex.part, pointIndex: vertex.vertex }
        : null
      : cutSpotAt(
          line,
          at,
          VERTEX_REACH_PX * pixel,
          lineReachPx(
            lineStyleFromProperties(line.properties, false).width ??
              defaultWidth,
          ) * pixel,
        );

  const enclosing =
    geometry.type === 'Polygon' && geometry.coordinates.length === 1 && !vertex
      ? enclosingPolygon(features!, index)
      : undefined;

  const remove = (target: Selection) => {
    trackMatomo(['trackEvent', 'Drawing', 'deleteHere', target.type]);

    dispatch(deleteFeature(target));

    // The deletion closes the selected feature's panel.
    dispatch(drawingMeasure({}));

    onAct();
  };

  return (
    <>
      {cut && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'splitHere']);

            const { segmentIndex, pointIndex, insert } = cut;

            if (insert) {
              dispatch(
                dataViewerInsertVertex({
                  index,
                  part: segmentIndex,
                  vertex: pointIndex,
                  position: insert,
                }),
              );
            }

            dispatch(
              dataViewerSplitTrack({
                featureIndex: index,
                segmentIndex,
                pointIndex,
              }),
            );

            dispatch(drawingMeasure({}));

            onAct();
          }}
        >
          <RiScissorsFill />
          <MenuLabel>
            <Text m={dm} k="drawMenu.splitLine" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {vertex && vertices && vertices.length > (area ? 3 : 2) && (
        <Dropdown.Item
          as="button"
          onClick={() =>
            remove({
              type: 'vertex',
              id: index,
              part: vertex.part,
              vertex: vertex.vertex,
            })
          }
        >
          <FaTrash />
          <MenuLabel>
            <Text m={dm} k="drawMenu.deletePoint" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {geometry.type === 'Polygon' && !handle && hole === undefined && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'cutHoleHere']);

            dispatch(openTool('draw-polygons'));

            const [lon] = geometry.coordinates[0]![0]!;

            // The map may show another world copy than the polygon's own.
            dispatch(
              dataViewerDrawStart({
                ring: index,
                position: [nearLon(at.lon, lon!), at.lat],
              }),
            );

            dispatch(drawingMeasure({}));

            onAct();
          }}
        >
          <RiScissorsFill />
          <MenuLabel>
            <Text m={dm} k="drawMenu.cutHole" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {enclosing !== undefined && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'makeHoleHere']);

            dispatch(dataViewerMakeHole({ index, parent: enclosing }));

            dispatch(drawingMeasure({}));

            onAct();
          }}
        >
          <FaObjectGroup />
          <MenuLabel>
            <Text m={drm} k="makeHole" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {hole !== undefined ? (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'detachHoleHere']);

            dispatch(dataViewerDetachHole({ index, part: hole }));

            dispatch(drawingMeasure({}));

            onAct();
          }}
        >
          <FaObjectUngroup />
          <MenuLabel>
            <Text m={drm} k="detachHole" />
          </MenuLabel>
        </Dropdown.Item>
      ) : (
        !vertex &&
        isBreakable(loaded) && (
          <Dropdown.Item
            as="button"
            onClick={() => {
              trackMatomo([
                'trackEvent',
                'DataViewer',
                'breakApart',
                geometry.type,
              ]);

              dispatch(dataViewerExplodeTrack(index));

              dispatch(drawingMeasure({}));

              onAct();
            }}
          >
            <FaObjectUngroup />
            <MenuLabel>
              <Text m={dm} k="breakApart" />
            </MenuLabel>
          </Dropdown.Item>
        )
      )}

      <Dropdown.Item
        as="button"
        onClick={() =>
          remove({
            type: 'feature',
            id: index,
            ...(hole !== undefined && { part: hole }),
          })
        }
      >
        <FaTrash className="text-danger" />
        <MenuLabel>
          <Text
            m={dm}
            k={
              line
                ? 'drawMenu.deleteLine'
                : hole !== undefined
                  ? 'drawMenu.deleteHole'
                  : area
                    ? 'drawMenu.deleteArea'
                    : 'drawMenu.deletePoint'
            }
          />
        </MenuLabel>
      </Dropdown.Item>

      <Dropdown.Divider />
    </>
  );
}
