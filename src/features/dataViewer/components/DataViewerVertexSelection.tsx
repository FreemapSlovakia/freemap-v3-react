import { selectFeature, setActiveModal } from '@app/store/actions.js';
import { useDrawingMessages } from '@features/drawing/translations/useDrawingMessages.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { PlaceActionsButton } from '@shared/components/PlaceActionsButton.js';
import { Selection } from '@shared/components/Selection.js';
import { wrapLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { Button } from 'react-bootstrap';
import { FaDrawPolygon, FaRegPlayCircle, FaTable } from 'react-icons/fa';
import { MdTimeline } from 'react-icons/md';
import { RiScissorsFill } from 'react-icons/ri';
import { TbArrowsJoin } from 'react-icons/tb';
import { useDispatch } from 'react-redux';
import { lineEndAt } from '../joinTracks.js';
import {
  dataViewerDrawContinue,
  dataViewerSetJoining,
  dataViewerSplitTrack,
} from '../model/actions.js';
import { isCutVertex } from '../splitTrack.js';
import { isTrackLine, trackLineFeatures } from '../trackSelection.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';
import { editableParts, isAreal, minVertices } from '../vertexEditing.js';
import { DataViewerToggleButton } from './DataViewerToggleButton.js';

export default function DataViewerVertexSelection(): ReactElement | null {
  const dispatch = useDispatch();

  const m = useMessages();

  const dm = useDrawingMessages();

  const dvm = useDataViewerMessages();

  const selection = useAppSelector((state) => state.main.selection);

  const trackGeojson = useAppSelector(
    (state) => state.trackViewer.trackGeojson,
  );

  const feature =
    selection?.type === 'vertex'
      ? trackGeojson?.features[selection.id]
      : undefined;

  const vertices =
    feature && selection?.type === 'vertex'
      ? editableParts(feature.geometry)?.[selection.part]
      : undefined;

  // The feature or the vertex may have gone while its selection lingers.
  if (
    !feature ||
    !vertices ||
    selection?.type !== 'vertex' ||
    selection.vertex >= vertices.length
  ) {
    return null;
  }

  const { id: index, part, vertex } = selection;

  const ring = isAreal(feature.geometry);

  const line = isTrackLine(feature) ? feature : undefined;

  const lineEnd = line && lineEndAt(line, part, vertex);

  const [lon, lat] = vertices[vertex]!;

  const place = wrapLon({ lat: lat!, lon: lon! });

  return (
    <Selection
      control={<DataViewerToggleButton />}
      icon={ring ? <FaDrawPolygon /> : <MdTimeline />}
      label={ring ? m?.selections.polygonPoint : m?.selections.linePoint}
      deletable={vertices.length > minVertices(feature.geometry)}
    >
      <LongPressTooltip priority={5} label={dvm?.vertex.menuItem}>
        {({ label, labelClassName, props }) => (
          <Button
            variant="secondary"
            onClick={() =>
              dispatch(setActiveModal({ type: 'data-viewer-vertex' }))
            }
            {...props}
          >
            <FaTable />
            <span className={labelClassName}> {label}</span>
          </Button>
        )}
      </LongPressTooltip>

      {line && isCutVertex(line, part, vertex) && (
        <LongPressTooltip priority={5} label={dm?.split}>
          {({ label, labelClassName, props }) => (
            <Button
              variant="secondary"
              onClick={() =>
                dispatch(
                  dataViewerSplitTrack({
                    featureIndex: index,
                    segmentIndex: part,
                    pointIndex: vertex,
                  }),
                )
              }
              {...props}
            >
              <RiScissorsFill />
              <span className={labelClassName}> {label}</span>
            </Button>
          )}
        </LongPressTooltip>
      )}

      {lineEnd && trackLineFeatures(trackGeojson).length > 1 && (
        <LongPressTooltip priority={5} label={dvm?.join.with}>
          {({ label, labelClassName, props }) => (
            <Button
              variant="secondary"
              onClick={() => {
                // The armed join's prompt rides the line's own selection.
                dispatch(selectFeature({ type: 'feature', id: index }));

                // This end meets the line clicked next.
                dispatch(
                  dataViewerSetJoining({
                    featureIndex: index,
                    mode: 'line',
                    end: lineEnd,
                  }),
                );
              }}
              {...props}
            >
              <TbArrowsJoin />
              <span className={labelClassName}> {label}</span>
            </Button>
          )}
        </LongPressTooltip>
      )}

      {lineEnd && (
        <LongPressTooltip priority={5} label={dm?.continue}>
          {({ label, labelClassName, props }) => (
            <Button
              variant="secondary"
              onClick={() =>
                dispatch(dataViewerDrawContinue({ index, part, vertex }))
              }
              {...props}
            >
              <FaRegPlayCircle />
              <span className={labelClassName}> {label}</span>
            </Button>
          )}
        </LongPressTooltip>
      )}

      <PlaceActionsButton lat={place.lat} lon={place.lon} selection />
    </Selection>
  );
}
