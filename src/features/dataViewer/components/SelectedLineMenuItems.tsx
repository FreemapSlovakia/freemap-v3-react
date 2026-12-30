import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { firstTrackTime, lineSegments, nearLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaRegPlayCircle } from 'react-icons/fa';
import { TbArrowsJoin, TbArrowsJoin2 } from 'react-icons/tb';
import { useDispatch } from 'react-redux';
import {
  canJoinTracks,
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
 * What the map's context menu offers for the selected line: going on to the
 * place, or joining with the line there. Nothing on the selected line itself.
 */
export function SelectedLineMenuItems({
  at,
  feature,
  onAct,
}: Props): ReactElement | null {
  const dm = useDataViewerMessages();

  const dispatch = useDispatch();

  const index = useAppSelector(({ main: { selection } }) =>
    selection?.type === 'feature' || selection?.type === 'vertex'
      ? selection.id
      : undefined,
  );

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

  const otherLine = other === undefined ? undefined : features[other];

  if (
    other !== undefined &&
    otherLine &&
    isTrackLine(otherLine) &&
    canJoinTracks(features, index, other)
  ) {
    // Two recorded tracks go in the order of their times instead.
    const end =
      firstTrackTime(line) && firstTrackTime(otherLine)
        ? undefined
        : nearerLineEnd(otherLine, position);

    const join = (mode: TrackJoinMode) => {
      trackMatomo(['trackEvent', 'Drawing', 'joinHere', mode]);

      dispatch(dataViewerSetJoining({ featureIndex: index, mode }));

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

        <Dropdown.Divider />
      </>
    );
  }

  const segments = lineSegments(line.geometry);

  const last = segments.at(-1);

  if (!last?.length) {
    return null;
  }

  return (
    <>
      <Dropdown.Item
        as="button"
        onClick={() => {
          trackMatomo(['trackEvent', 'Drawing', 'continueHere']);

          const fromStart = nearerLineEnd(line, position) === 'start';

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
