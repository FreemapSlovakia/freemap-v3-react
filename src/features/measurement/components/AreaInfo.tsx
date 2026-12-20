import { selectedFeatureIndexSelector } from '@app/store/selectors.js';
import {
  useVertexDragPreview,
  withDragPreview,
} from '@features/dataViewer/vertexDragPreview.js';
import { polygonMeasures } from '@features/drawing/measureLine.js';
import { formatArea, naturalAreaUnit } from '@shared/areaFormatter.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';

type Props = {
  /** The polygon's feature index as the panel opened. */
  index: number;
  areaLabel: string;
  perimeterLabel: string;
};

/**
 * A polygon's area and perimeter, laid out as a line's details are. Read from
 * the polygon itself, so it follows edits and a dragged vertex (a midpoint
 * pulled out only on release).
 * TODO undoing a move with the panel open can show another feature.
 */
export function AreaInfo({
  index: openedWith,
  areaLabel,
  perimeterLabel,
}: Props) {
  // The panel is the selected polygon's, which follows it as it is moved.
  const index = useAppSelector(selectedFeatureIndexSelector) ?? openedWith;

  const language = useAppSelector((state) => state.l10n.language);

  const feature = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features[index],
  );

  const dragPreview = useVertexDragPreview();

  const geometry =
    feature && withDragPreview(feature, index, dragPreview).geometry;

  if (geometry?.type !== 'Polygon') {
    return null;
  }

  const { area, perimeter } = polygonMeasures(geometry.coordinates);

  return (
    <dl className="m-0 dl-horizontal">
      <dt>{`${areaLabel}:`}</dt>

      <dd className="infoValue">
        {formatArea(area, naturalAreaUnit(area), language)}
      </dd>

      <dt>{`${perimeterLabel}:`}</dt>

      <dd className="infoValue">{formatDistance(perimeter, language)}</dd>
    </dl>
  );
}
