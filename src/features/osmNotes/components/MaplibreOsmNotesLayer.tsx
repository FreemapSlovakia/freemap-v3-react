import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import { truncateLabel } from '@features/map/maplibre/overlays/labelBox.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { usePermanentLabels } from '@shared/permanentLabels.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { type ReactElement, useCallback, useMemo } from 'react';
import { FaStickyNote } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import type { OsmNote } from '../model/actions.js';
import { shownOsmNotesSelector } from '../model/selectors.js';
import { useOsmNotesMessages } from '../translations/useOsmNotesMessages.js';

const NOTE_ICON = <FaStickyNote />;

/** The notes as `OsmNotesLayer` draws them, for `PointsOverlay`. */
export function osmNoteFeatures(
  notes: OsmNote[],
  selectedId: number | undefined,
  labelled: boolean,
  anonymous: string,
): PointCollection {
  return {
    type: 'FeatureCollection',
    features: notes.flatMap((note) => {
      const selected = note.id === selectedId;

      const icon = markerImageId({
        faIcon: NOTE_ICON,
        halo: selected ? SELECTION_COLOR : undefined,
      });

      if (icon === undefined) {
        return [];
      }

      const [first] = note.comments;

      // The opening comment, as a changeset's marker shows its comment.
      return [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [note.lon, note.lat] },
          properties: {
            id: String(note.id),
            icon,
            shape: 'pin',
            ...(selected && { selected }),
            labelMode: labelled || selected ? 'permanent' : 'hover',
            labelName: `${first?.user ?? anonymous}: `,
            labelText: truncateLabel(first?.text ?? '', 32),
          },
        },
      ];
    }),
  };
}

/** `OsmNotesLayer` on the MapLibre map. */
export function MaplibreOsmNotesLayer(): ReactElement {
  const shown = useAppSelector(shownOsmNotesSelector);

  const selectedId = useAppSelector((state) => state.osmNotes.selected?.id);

  const interactive = useAppSelector(selectingModeSelector);

  const labelled = usePermanentLabels();

  const m = useOsmNotesMessages();

  const anonymous = m?.anonymous ?? '';

  const dispatch = useDispatch();

  const data = useMemo(
    () => osmNoteFeatures(shown, selectedId, labelled, anonymous),
    [shown, selectedId, labelled, anonymous],
  );

  const handleClick = useCallback(
    (id: string) => {
      trackMatomo(['trackEvent', 'OsmNotes', 'show']);

      dispatch(selectFeature({ type: 'osm-note', id: Number(id) }));
    },
    [dispatch],
  );

  return (
    <PointsOverlay
      id="fm-osm-notes"
      data={data}
      interactive={interactive}
      onClick={handleClick}
    />
  );
}
