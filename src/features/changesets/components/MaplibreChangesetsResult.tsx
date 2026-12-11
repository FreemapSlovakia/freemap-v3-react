import { selectingModeSelector } from '@app/store/selectors.js';
import { fitMapToBbox } from '@features/map/fitMapToBbox.js';
import { truncateLabel } from '@features/map/maplibre/overlays/labelBox.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { COLORS } from '@shared/colors.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { usePermanentLabels } from '@shared/permanentLabels.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { Feature, Polygon } from 'geojson';
import { type ReactElement, useCallback, useMemo } from 'react';
import { FaPencilAlt } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import {
  type Changeset,
  changesetsHover,
  changesetsInspect,
} from '../model/actions.js';
import { changesetCenter } from '../model/changesetDiff.js';

const ONE_DAY = 1000 * 60 * 60 * 24;

const PENCIL_ICON = <FaPencilAlt color={COLORS.normal} />;

/** 1 for a fresh changeset, down to 0.6 for one as old as the days shown. */
export function changesetOpacity(
  changeset: Changeset,
  days: number | null,
  now: number,
): number {
  if (days === null) {
    return 1;
  }

  const age = (now - changeset.closedAt.getTime()) / ONE_DAY;

  return ((days - age) / days) * 0.4 + 0.6;
}

/** The changesets as `ChangesetsResult` draws them, for `PointsOverlay`. */
export function changesetFeatures(
  changesets: Changeset[],
  {
    days,
    now,
    labelled,
    hovered,
  }: {
    days: number | null;
    now: number;
    labelled: boolean;
    hovered: number | null;
  },
): PointCollection {
  const icon = markerImageId({ faIcon: PENCIL_ICON });

  return {
    type: 'FeatureCollection',
    features: icon
      ? changesets.map((changeset) => {
          const { lat, lon } = changesetCenter(changeset);

          // Hovered in the panel's list too, the marker says which it is: on
          // top, its label placed first.
          const hover = changeset.id === hovered;

          return {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [lon, lat] },
            properties: {
              id: String(changeset.id),
              icon,
              shape: 'pin',
              opacity: changesetOpacity(changeset, days, now),
              ...(hover && { selected: true }),
              labelMode: labelled || hover ? 'permanent' : 'hover',
              labelName: `${changeset.userName}: `,
              labelText: truncateLabel(changeset.description ?? '', 32),
            },
          };
        })
      : [],
  };
}

/** `ChangesetsResult` on the MapLibre map. */
export function MaplibreChangesetsResult(): ReactElement | null {
  const changesets = useAppSelector((state) => state.changesets.changesets);

  const days = useAppSelector((state) => state.changesets.days);

  const inspecting = useAppSelector(
    (state) => state.changesetInspector.inspected !== null,
  );

  // Not while a map-click tool takes the clicks.
  const interactive = useAppSelector(selectingModeSelector);

  // Its marker or its row in the Map layers panel.
  const hovered = useAppSelector((state) => state.changesets.hovered);

  const labelled = usePermanentLabels();

  const dispatch = useDispatch();

  // Recomputed with the list; the age fade needs no finer clock.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the time is read with the list
  const now = useMemo(() => Date.now(), [changesets]);

  const data = useMemo(
    () => changesetFeatures(changesets, { days, now, labelled, hovered }),
    [changesets, days, now, labelled, hovered],
  );

  const byId = useCallback(
    (id: string) => changesets.find((c) => String(c.id) === id),
    [changesets],
  );

  const handleClick = useCallback(
    (id: string) => {
      const changeset = byId(id);

      if (!changeset) {
        return;
      }

      // Clears the hover too: the markers go, so no hover end follows.
      dispatch(changesetsInspect(changeset.id));

      trackMatomo(['trackEvent', 'Changesets', 'inspect']);

      fitMapToBbox(dispatch, changeset.bbox, { padding: 40, maxZoom: 17 });
    },
    [byId, dispatch],
  );

  const handleHover = useCallback(
    (id: string | null) => {
      if (interactive) {
        dispatch(changesetsHover(id === null ? null : Number(id)));
      }
    },
    [interactive, dispatch],
  );

  // A marker gone without a hover end (tool closed, list refreshed) takes its
  // outline along.
  const outlined =
    (interactive && changesets.find((changeset) => changeset.id === hovered)) ||
    null;

  const outline = useMemo((): Feature<Polygon> | null => {
    if (!outlined) {
      return null;
    }

    const [w, s, e, n] = outlined.bbox;

    return {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [w, s],
            [e, s],
            [e, n],
            [w, n],
            [w, s],
          ],
        ],
      },
    };
  }, [outlined]);

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  if (inspecting) {
    return null;
  }

  return (
    <>
      {outline && (
        <Source id="fm-changeset-outline" type="geojson" data={outline}>
          <Layer
            id="fm-changeset-outline/fill"
            type="fill"
            beforeId={SLOTS.lines}
            paint={{
              'fill-color': COLORS.normal,
              'fill-opacity': 0.1 * featuresOpacity,
            }}
          />

          <Layer
            id="fm-changeset-outline/line"
            type="line"
            beforeId={SLOTS.lines}
            paint={{
              'line-color': COLORS.normal,
              'line-width': 2,
              'line-opacity': featuresOpacity,
            }}
          />
        </Source>
      )}

      <PointsOverlay
        id="fm-changesets"
        data={data}
        interactive={interactive}
        onClick={handleClick}
        onHover={handleHover}
      />
    </>
  );
}
