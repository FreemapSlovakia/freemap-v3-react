import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import {
  firstTrackTime,
  lineSegments,
  nearLon,
  positionsEqual,
} from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaRegPlayCircle } from 'react-icons/fa';
import { TbArrowMoveRight, TbArrowsJoin, TbArrowsJoin2 } from 'react-icons/tb';
import { useDispatch } from 'react-redux';
import {
  canJoinTracks,
  lineEndAt,
  nearerLineEnd,
  type TrackJoinMode,
} from '../joinTracks.js';
import {
  dataViewerDrawAppend,
  dataViewerDrawContinue,
  dataViewerJoinTracks,
  dataViewerMoveVertex,
  dataViewerSetJoining,
} from '../model/actions.js';
import {
  loadedFeatureOf,
  placeForPointOf,
} from '../model/dataViewerFeatures.js';
import { isTrackLine } from '../trackSelection.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';
import { editableParts } from '../vertexEditing.js';
import { VERTEX_HANDLES_SOURCE, vertexOfHandle } from '../vertexHandle.js';

type Props = {
  at: LatLon;
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers for the selected line, polygon or point. */
export function SelectedShapeMenuItems(props: Props): ReactElement | null {
  const line = useLineItems(props);

  const move = useMovePointItem(props);

  return line || move ? (
    <>
      {line}
      {move}
      <Dropdown.Divider />
    </>
  ) : null;
}

/** Moving the selected point to the place, but not onto a point of its own shape. */
function useMovePointItem({ at, feature, onAct }: Props): ReactElement | null {
  const dm = useDataViewerMessages();

  const dispatch = useDispatch();

  const selection = useAppSelector(({ main: { selection } }) =>
    selection?.type === 'vertex' ? selection : undefined,
  );

  const geometry = useAppSelector((state) =>
    selection
      ? state.trackViewer.trackGeojson?.features[selection.id]?.geometry
      : undefined,
  );

  const vertices =
    selection && geometry && editableParts(geometry)?.[selection.part];

  const vertex = selection && vertices?.[selection.vertex];

  if (!selection || !vertex || vertexOfHandle(feature)) {
    return null;
  }

  // The map may show another world copy than the shape's own.
  const { lat, lon } = placeForPointOf(selection.id, feature, at);

  const position = [nearLon(lon, vertex[0]!), lat];

  if (vertices.some((other) => positionsEqual(other, position))) {
    return null;
  }

  return (
    <Dropdown.Item
      as="button"
      onClick={() => {
        trackMatomo(['trackEvent', 'Drawing', 'movePointHere']);

        dispatch(
          dataViewerMoveVertex({
            index: selection.id,
            part: selection.part,
            vertex: selection.vertex,
            position,
          }),
        );

        dispatch(drawingMeasure({}));

        onAct();
      }}
    >
      <TbArrowMoveRight />
      <MenuLabel>
        <Text m={dm} k="drawMenu.movePoint" />
      </MenuLabel>
    </Dropdown.Item>
  );
}

/**
 * For the selected line: joining with the
 * line there, or going on to the place from the end point selected. Nothing on
 * the selected line itself.
 */
function useLineItems({ at, feature, onAct }: Props): ReactElement | null {
  const dm = useDataViewerMessages();

  const dispatch = useDispatch();

  const selection = useAppSelector(({ main: { selection } }) =>
    selection?.type === 'feature' || selection?.type === 'vertex'
      ? selection
      : undefined,
  );

  const index = selection?.id;

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const line = index === undefined ? undefined : features?.[index];

  if (!features || index === undefined || !line || !isTrackLine(line)) {
    return null;
  }

  const other = loadedFeatureOf(feature);

  if (other === index || feature?.source === VERTEX_HANDLES_SOURCE) {
    return null;
  }

  const position = [at.lon, at.lat];

  const picked =
    selection?.type === 'vertex'
      ? lineEndAt(line, selection.part, selection.vertex)
      : undefined;

  const otherLine = other === undefined ? undefined : features[other];

  if (
    other !== undefined &&
    otherLine &&
    isTrackLine(otherLine) &&
    canJoinTracks(features, index, other)
  ) {
    // Two recorded tracks go in the order of their times instead.
    const end =
      !picked && firstTrackTime(line) && firstTrackTime(otherLine)
        ? undefined
        : nearerLineEnd(otherLine, position);

    const join = (mode: TrackJoinMode) => {
      trackMatomo(['trackEvent', 'Drawing', 'joinHere', mode]);

      dispatch(
        dataViewerSetJoining({
          featureIndex: index,
          mode,
          ...(mode === 'line' && picked && { end: picked }),
        }),
      );

      dispatch(dataViewerJoinTracks(other, mode === 'line' ? end : undefined));

      onAct();
    };

    return (
      <>
        <Dropdown.Item as="button" onClick={() => join('line')}>
          <TbArrowsJoin />
          <MenuLabel>
            <Text m={dm} k="drawMenu.join" />
          </MenuLabel>
        </Dropdown.Item>

        <Dropdown.Item as="button" onClick={() => join('segments')}>
          <TbArrowsJoin2 />
          <MenuLabel>
            <Text m={dm} k="join.asSegments" />
          </MenuLabel>
        </Dropdown.Item>
      </>
    );
  }

  const segments = lineSegments(line.geometry);

  const last = segments.at(-1);

  if (!picked || !last?.length) {
    return null;
  }

  return (
    <Dropdown.Item
      as="button"
      onClick={() => {
        trackMatomo(['trackEvent', 'Drawing', 'continueHere']);

        const fromStart = picked === 'start';

        const [endLon] = fromStart ? segments[0]![0]! : last.at(-1)!;

        dispatch(
          dataViewerDrawContinue(
            fromStart
              ? { index, part: 0, vertex: 0 }
              : {
                  index,
                  part: segments.length - 1,
                  vertex: last.length - 1,
                },
          ),
        );

        // The map may show another world copy than the line's own.
        dispatch(dataViewerDrawAppend([nearLon(at.lon, endLon!), at.lat]));

        dispatch(drawingMeasure({}));

        onAct();
      }}
    >
      <FaRegPlayCircle />
      <MenuLabel>
        <Text m={dm} k="drawMenu.continueLine" />
      </MenuLabel>
    </Dropdown.Item>
  );
}
