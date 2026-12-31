import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { lineSegments, nearLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaRegPlayCircle } from 'react-icons/fa';
import { TbArrowsJoin, TbArrowsJoin2 } from 'react-icons/tb';
import { useDispatch } from 'react-redux';
import { useConfirmJoin } from '../hooks/useConfirmJoin.js';
import {
  canJoinTracks,
  isLineEnd,
  lineEndAt,
  nearerLineEnd,
  type TrackJoinMode,
} from '../joinTracks.js';
import {
  dataViewerDrawAppend,
  dataViewerDrawContinue,
  dataViewerJoinTracks,
  dataViewerSetJoining,
} from '../model/actions.js';
import { loadedFeatureOf } from '../model/dataViewerFeatures.js';
import { isTrackLine } from '../trackSelection.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';
import { VERTEX_HANDLES_SOURCE } from '../vertexHandle.js';

type Props = {
  at: LatLon;
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/**
 * What the map's context menu offers for the selected line: joining with the
 * line whose end is there, or going on to the place from the end point selected. Nothing on
 * the selected line itself.
 */
export function SelectedLineMenuItems({
  at,
  feature,
  onAct,
}: Props): ReactElement | null {
  const dm = useDataViewerMessages();

  const dispatch = useDispatch();

  const confirmJoin = useConfirmJoin();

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

  const picked =
    selection?.type === 'vertex'
      ? lineEndAt(line, selection.part, selection.vertex)
      : undefined;

  const otherLine = other === undefined ? undefined : features[other];

  if (
    other !== undefined &&
    otherLine &&
    isTrackLine(otherLine) &&
    isLineEnd(otherLine, at) &&
    canJoinTracks(features, index, other)
  ) {
    const join = (mode: TrackJoinMode) => {
      const ends =
        mode === 'line'
          ? { a: picked, b: nearerLineEnd(otherLine, [at.lon, at.lat]) }
          : {};

      confirmJoin({ target: index, other, mode, ends }, () => {
        trackMatomo(['trackEvent', 'Drawing', 'joinHere', mode]);

        dispatch(
          dataViewerSetJoining({
            featureIndex: index,
            mode,
            ...(ends.a && { end: ends.a }),
          }),
        );

        dispatch(dataViewerJoinTracks(other, ends.b));
      });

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

        <Dropdown.Divider />
      </>
    );
  }

  const segments = lineSegments(line.geometry);

  const last = segments.at(-1);

  if (!picked || !last?.length) {
    return null;
  }

  return (
    <>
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
      <Dropdown.Divider />
    </>
  );
}
