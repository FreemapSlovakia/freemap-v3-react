import { ColorizeLegend } from '@shared/colorizers/components/ColorizeLegend.js';
import { useUnlockedColorizingMode } from '@shared/colorizers/premiumColorize.js';
import {
  LegendShell,
  LegendSwatch,
  LegendSwatches,
} from '@shared/components/Legend.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { Feature, LineString } from 'geojson';
import { useMemo } from 'react';
import { FaPalette } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { dataViewerSetColorizeLegend } from '../model/actions.js';
import { categoryColors } from '../propertyColorize.js';
import { trackLineParts } from '../trackLineParts.js';
import { DataViewerToggleButton } from './DataViewerToggleButton.js';

/**
 * The loaded track's colorize legend. Mounted beside the toolbars for the same
 * reason as the route planner's — see {@link RoutePlannerColorizeLegend}.
 */
export default function DataViewerColorizeLegend() {
  const dispatch = useDispatch();

  const colorizeTrackBy = useUnlockedColorizingMode(
    useAppSelector((state) => state.trackViewer.colorizeTrackBy),
  );

  const colorizeByProperty = useAppSelector(
    (state) => state.trackViewer.colorizeByProperty,
  );

  const colorizeLegend = useAppSelector(
    (state) => state.trackViewerSettings.colorizeLegend,
  );

  // The line the map colorizes — the densified copy where there is one — or the
  // scale would be the range of other values than the colours drawn.
  const trackGeojson = useAppSelector(
    (state) =>
      state.trackViewer.renderTrackGeojson ?? state.trackViewer.trackGeojson,
  );

  const lineFeatures = useMemo<Feature<LineString>[]>(
    () => trackLineParts(trackGeojson),
    [trackGeojson],
  );

  const categories = useMemo(
    () =>
      colorizeByProperty && trackGeojson
        ? [...categoryColors(trackGeojson.features, colorizeByProperty)]
        : [],
    [trackGeojson, colorizeByProperty],
  );

  const close = () => dispatch(dataViewerSetColorizeLegend(false));

  if (!colorizeLegend) {
    return null;
  }

  if (colorizeByProperty) {
    return categories.length ? (
      <LegendShell
        icon={<FaPalette />}
        label={colorizeByProperty.key}
        control={<DataViewerToggleButton />}
        onClose={close}
      >
        <LegendSwatches>
          {categories.map(([value, color]) => (
            <LegendSwatch key={value} color={color} label={value} />
          ))}
        </LegendSwatches>
      </LegendShell>
    ) : null;
  }

  if (!colorizeTrackBy || !lineFeatures.length) {
    return null;
  }

  return (
    <ColorizeLegend
      mode={colorizeTrackBy}
      control={<DataViewerToggleButton />}
      features={lineFeatures}
      onClose={close}
    />
  );
}
