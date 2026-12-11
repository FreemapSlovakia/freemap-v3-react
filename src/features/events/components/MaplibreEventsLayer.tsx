import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNow } from '@shared/hooks/useNow.js';
import eventsBody from '@shared/mapLibrary/defs/events.js';
import { type ReactElement, useCallback, useMemo } from 'react';
import { FaCalendarDay } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import type { EventSummary } from '../model/actions.js';
import { eventColor, stackOrder } from '../model/colorize.js';
import { eventsLayerOnSelector, selectedEventId } from '../model/selectors.js';
import { iconOfKind } from '../model/transports.js';

const CALENDAR_ICON = <FaCalendarDay />;

type Shown = { event: EventSummary; rank: number; color: string };

/** The events as `EventsLayer` draws them, for `PointsOverlay`. */
export function eventFeatures(
  shown: Shown[],
  selectedId: string | null,
): PointCollection {
  return {
    type: 'FeatureCollection',
    features: shown.flatMap(({ event, rank, color }) => {
      const selected = event.id === selectedId;

      const icon = markerImageId({
        color,
        // One kind of transport shows as itself; several can't share the glyph.
        faIcon:
          (event.transports.length === 1 && iconOfKind(event.transports[0]!)) ||
          CALENDAR_ICON,
        halo: selected ? SELECTION_COLOR : undefined,
      });

      return icon === undefined
        ? []
        : [
            {
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [event.startPoint.lon, event.startPoint.lat],
              },
              properties: {
                id: String(event.id),
                icon,
                shape: 'pin',
                order: rank,
                ...(selected && { selected }),
                labelMode: 'hover',
                labelText: event.title,
              },
            },
          ];
    }),
  };
}

/** `EventsLayer` on the MapLibre map. */
export function MaplibreEventsLayer(): ReactElement | null {
  const list = useAppSelector((state) => state.events.list);

  const selected = useAppSelector((state) => state.events.selected);

  const selectedId = useAppSelector(selectedEventId);

  const layerActive = useAppSelector(eventsLayerOnSelector);

  const colorizeBy = useAppSelector((state) => state.eventsSettings.colorizeBy);

  const userId = useAppSelector((state) => state.auth.user?.id);

  const zoomOk = useAppSelector(
    (state) => state.map.zoom >= (eventsBody.minZoom ?? 0),
  );

  const interactive = useAppSelector(selectingModeSelector);

  const dispatch = useDispatch();

  // Ticking, as "when" ranks and colours by what has started.
  const now = useNow();

  // Only "when" ranks by the time: the others aren't re-sorted every minute.
  const rankNow = colorizeBy === 'when' ? now : 0;

  const ranked = useMemo(
    () => stackOrder(list, colorizeBy, userId, rankNow),
    [list, colorizeBy, userId, rankNow],
  );

  // By its id: the full one, or while it loads its summary. The filter may have
  // dropped it, and zoomed out it is the only one shown.
  const selectedItem =
    selected?.id === selectedId
      ? selected
      : list.find((e) => e.id === selectedId);

  const data = useMemo(
    () =>
      eventFeatures(
        [
          ...(zoomOk ? ranked : [])
            .map((event, rank) => ({ event, rank }))
            .filter(({ event }) => event.id !== selectedId),
          ...(selectedItem
            ? [{ event: selectedItem, rank: ranked.length }]
            : []),
        ].map(({ event, rank }) => ({
          event,
          rank,
          color: eventColor(event, colorizeBy, userId, now),
        })),
        selectedId,
      ),
    [ranked, zoomOk, selectedId, selectedItem, colorizeBy, userId, now],
  );

  const handleClick = useCallback(
    (id: string) => {
      const event = list.find((e) => String(e.id) === id) ?? selectedItem;

      if (event) {
        dispatch(selectFeature({ type: 'event', id: event.id }));
      }
    },
    [list, selectedItem, dispatch],
  );

  return layerActive ? (
    <PointsOverlay
      id="fm-events"
      data={data}
      interactive={interactive}
      onClick={handleClick}
      ordered
      low
    />
  ) : null;
}
