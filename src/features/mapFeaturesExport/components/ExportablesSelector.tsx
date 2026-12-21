import { Text } from '@features/l10n/Text.js';
import { hasGeometry } from '@features/search/model/resultUtils.js';
import { activeSearchResultSelector } from '@features/search/model/selectors.js';
import { OfflineBadge } from '@shared/components/OfflineBadge.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { featureIdsEqual } from '@shared/types/featureId.js';
import type { ReactElement } from 'react';
import { ToggleButton } from 'react-bootstrap';
import type { IconType } from 'react-icons';
import {
  FaBullseye,
  FaCamera,
  FaDrawPolygon,
  FaMapMarkerAlt,
  FaRoute,
  FaSearch,
} from 'react-icons/fa';
import { MdTimeline } from 'react-icons/md';
import { TbMapPins } from 'react-icons/tb';
import type { Exportable } from '../model/actions.js';
import { featureExportable } from '../model/selectionFilter.js';
import { useMapFeaturesExportMessages } from '../translations/useMapFeaturesExportMessages.js';

// The selectable map-feature sources, in display order, with their icon and
// whether Garmin Connect can receive them.
export const exportableDefinitions: readonly [
  type: Exportable,
  Icon: IconType,
  garmin: boolean,
][] = [
  ['plannedRoute', FaRoute, true],
  ['objects', TbMapPins, false],
  ['pictures', FaCamera, false],
  ['drawingLines', MdTimeline, true],
  ['drawingAreas', FaDrawPolygon, false],
  ['drawingPoints', FaMapMarkerAlt, false],
  ['tracking', FaBullseye, true],
  ['search', FaSearch, true],
];

// What the elevation control can do with a source:
// - `none`: geometry can't carry elevation (polygon outlines) — always skipped.
// - `fillable`: can carry elevation but never arrives with a recorded value, so
//   only "keep as-is" (no elevation) and "fill missing" (compute) differ.
// - `recorded`: may arrive with a real elevation (ele tag, GPS altitude, routing
//   or imported/searched coordinate z), so keep/fill/override are all distinct.
export type ElevationCapability = 'none' | 'fillable' | 'recorded';

export const elevationCapabilities: Record<Exportable, ElevationCapability> = {
  plannedRoute: 'recorded',
  objects: 'recorded',
  pictures: 'fillable',
  drawingLines: 'recorded',
  drawingAreas: 'none',
  drawingPoints: 'recorded',
  tracking: 'recorded',
  search: 'recorded',
};

// Which feature sources currently have data to export, encoded as the
// `|a|b|`-delimited string the export modals use for selection bookkeeping.
// Shared so the data export and the raster map export agree on availability.
export function useAvailableExportables(): string {
  return useAppSelector((state) => {
    const exportables: Exportable[] = [];

    if (state.search.selectedResults.some(hasGeometry)) {
      exportables.push('search');
    }

    // Isochrones replace the route alternatives, and the route source exports
    // them in its place.
    if (
      state.routePlanner.alternatives.length ||
      state.routePlanner.isochrones?.length
    ) {
      exportables.push('plannedRoute');
    }

    if (state.objects.objects.length) {
      exportables.push('objects');
    }

    if (state.map.layers.includes('I')) {
      exportables.push('pictures');
    }

    const kinds = new Set(
      state.trackViewer.trackGeojson?.features.map(({ geometry }) =>
        featureExportable(geometry),
      ),
    );

    for (const kind of [
      'drawingLines',
      'drawingAreas',
      'drawingPoints',
    ] as const) {
      if (kinds.has(kind)) {
        exportables.push(kind);
      }
    }

    if (state.tracking.tracks.length) {
      exportables.push('tracking');
    }

    return `|${exportables.map((e) => `${e}|`).join('')}`;
  });
}

// Maps the currently-selected map feature to the single exportable that can
// export just it, or null when nothing is selected (or the selection has no
// data to export). Drives the modal's "only selected item" toggle.
export function useSelectedExportable(): Exportable | null {
  return useAppSelector((state): Exportable | null => {
    const selection = state.main.selection;

    if (!selection) {
      return null;
    }

    switch (selection.type) {
      case 'feature':
      case 'vertex': {
        const feature = state.trackViewer.trackGeojson?.features[selection.id];

        return feature ? featureExportable(feature.geometry) : null;
      }

      case 'objects':
        return state.objects.objects.some((o) =>
          featureIdsEqual(o.id, selection.id),
        )
          ? 'objects'
          : null;

      case 'tracking':
        // Only offer the toggle when the selected token actually resolves to a
        // track; a device picked in the settings form (a numeric device id, not
        // a track token) wouldn't narrow to anything.
        return state.tracking.tracks.some(
          (t) => String(t.token) === String(selection.id),
        )
          ? 'tracking'
          : null;

      case 'route-point':
      case 'route-leg':
        return state.routePlanner.alternatives.length ? 'plannedRoute' : null;

      case 'search': {
        // The selected result itself, not merely some shown one: narrowing the
        // export to a result that carries no geometry would write nothing.
        const result = activeSearchResultSelector(state);

        return result && hasGeometry(result) ? 'search' : null;
      }

      default:
        return null;
    }
  });
}

type Props = {
  /** Current selection as a `|a|b|`-delimited string. */
  value: string;
  /** Available (selectable) sources as a `|a|b|`-delimited string. */
  available: string;
  onChange: (next: string) => void;
  /** The sources offered; all by default. */
  types?: readonly Exportable[];
};

// The checkbox group of map-feature sources shared by the data and map export
// modals and, narrowed by `types`, the terrain model.
export function ExportablesSelector({
  value,
  available,
  onChange,
  types,
}: Props): ReactElement {
  const em = useMapFeaturesExportMessages();

  const toggle = (type: Exportable) => {
    onChange(
      value.includes(`|${type}|`)
        ? value.replace(`${type}|`, '')
        : `${value}${type}|`,
    );
  };

  return (
    <div className="d-flex flex-wrap gap-2">
      {exportableDefinitions
        .filter(([type]) => !types || types.includes(type))
        .map(([type, Icon]) => (
          <ToggleButton
            key={type}
            id={`chk-${type}`}
            type="checkbox"
            variant="outline-primary"
            value={type}
            checked={value.includes(`|${type}|`)}
            disabled={!available.includes(`|${type}|`)}
            onChange={() => toggle(type)}
          >
            <Icon />
            <Text m={em} k={`what.${type}`} />
            {type === 'pictures' && <OfflineBadge />}
          </ToggleButton>
        ))}
    </div>
  );
}
