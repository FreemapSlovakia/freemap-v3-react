import {
  deleteFeature,
  openTool,
  type Selection,
  selectFeature,
  setActiveModal,
} from '@app/store/actions.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { useDrawingMessages } from '@features/drawing/translations/useDrawingMessages.js';
import { elevationChartClose } from '@features/elevationChart/model/actions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuGroupHeader } from '@shared/components/MenuGroupHeader.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { metersPerPixel } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import {
  FaArrowsAlt,
  FaChartArea,
  FaClone,
  FaObjectGroup,
  FaObjectUngroup,
  FaRegPlayCircle,
  FaTable,
  FaTag,
  FaTrash,
} from 'react-icons/fa';
import { RiScissorsFill } from 'react-icons/ri';
import { useDispatch } from 'react-redux';
import { enclosingPolygon, holeStartAt } from '../enclosingPolygon.js';
import { isMovable } from '../featureEditing.js';
import { useDuplicateFeature } from '../hooks/useDuplicateFeature.js';
import { useStrokeWidth } from '../hooks/useStrokeWidth.js';
import { lineEndAt } from '../joinTracks.js';
import {
  dataViewerDetachHole,
  dataViewerDrawContinue,
  dataViewerDrawStart,
  dataViewerExplodeTrack,
  dataViewerInsertVertex,
  dataViewerMakeHole,
  dataViewerSetTransforming,
  dataViewerSplitTrack,
  dataViewerToggleElevationChart,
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
import { editableParts, isAreal, minVertices } from '../vertexEditing.js';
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

  const strokeWidth = useStrokeWidth();

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const chartOpen = useAppSelector(
    (state) => state.elevationChart.target?.type === 'track-viewer',
  );

  const activeTrackIndex = useAppSelector(
    (state) => state.trackViewer.activeTrackIndex,
  );

  const duplicate = useDuplicateFeature();

  const handle = handleOf(feature);

  const index = handle?.index ?? loadedFeatureOf(feature);

  const loaded = index === undefined ? undefined : features?.[index];

  if (index === undefined || !loaded) {
    return null;
  }

  const { type } = loaded.geometry;

  const line = isTrackLine(loaded) ? loaded : undefined;

  const area = isAreal(loaded.geometry);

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
          lineReachPx(strokeWidth(line)) * pixel,
        );

  const enclosing =
    geometry.type === 'Polygon' && geometry.coordinates.length === 1 && !vertex
      ? enclosingPolygon(features!, index)
      : undefined;

  // The feature itself, rather than a vertex or a hole of it.
  const whole = !vertex && hole === undefined;

  const charted = chartOpen && activeTrackIndex === index;

  const about =
    vertex || type === 'Point'
      ? 'point'
      : hole !== undefined
        ? 'hole'
        : area
          ? 'polygon'
          : 'line';

  const select = () => dispatch(selectFeature({ type: 'feature', id: index }));

  const remove = (target: Selection) => {
    trackMatomo(['trackEvent', 'Drawing', 'deleteHere', target.type]);

    dispatch(deleteFeature(target));

    // The deletion closes the selected feature's panel.
    dispatch(drawingMeasure({}));

    onAct();
  };

  // Off the outline the menu may be snapped to, and inside.
  const holeStart =
    geometry.type === 'Polygon' && !handle && hole === undefined
      ? holeStartAt(geometry, feature?.clicked ?? at)
      : undefined;

  return (
    <>
      <MenuGroupHeader>
        <Text k={`mapCtxMenu.about.${about}`} />
      </MenuGroupHeader>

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

      {vertex && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'pointDataHere']);

            dispatch(
              selectFeature({
                type: 'vertex',
                id: index,
                part: vertex.part,
                vertex: vertex.vertex,
              }),
            );

            dispatch(setActiveModal({ type: 'data-viewer-vertex' }));

            onAct();
          }}
        >
          <FaTable />
          <MenuLabel>
            <Text m={dm} k="vertex.menuItem" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {vertex && line && lineEndAt(line, vertex.part, vertex.vertex) && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'continueFromHere']);

            dispatch(
              dataViewerDrawContinue({
                index,
                part: vertex.part,
                vertex: vertex.vertex,
              }),
            );

            onAct();
          }}
        >
          <FaRegPlayCircle />
          <MenuLabel>
            <Text m={drm} k="continue" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {whole && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'propertiesHere']);

            select();

            dispatch(setActiveModal({ type: 'data-viewer-properties' }));

            onAct();
          }}
        >
          <FaTag />
          <MenuLabel>
            <Text m={drm} k="modify" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {whole && line && (
        <Dropdown.Item
          as="button"
          active={charted}
          onClick={() => {
            if (charted) {
              dispatch(elevationChartClose());
            } else {
              trackMatomo(['trackEvent', 'Drawing', 'elevationHere']);

              // An open chart follows the selected line.
              select();

              if (!chartOpen) {
                dispatch(dataViewerToggleElevationChart());
              }
            }

            onAct();
          }}
        >
          <FaChartArea />
          <MenuLabel>
            <Text k="general.elevationProfile" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {whole && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            duplicate(loaded);

            onAct();
          }}
        >
          <FaClone />
          <MenuLabel>
            <Text m={dm} k="duplicate" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {whole && isMovable(geometry) && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'moveHere']);

            select();

            dispatch(dataViewerSetTransforming('move'));

            onAct();
          }}
        >
          <FaArrowsAlt />
          <MenuLabel>
            <Text m={dm} k="move.action" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {vertex && vertices && vertices.length > minVertices(geometry) && (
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

      {holeStart && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Drawing', 'cutHoleHere']);

            dispatch(openTool('draw-polygons'));

            dispatch(dataViewerDrawStart({ ring: index, position: holeStart }));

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
