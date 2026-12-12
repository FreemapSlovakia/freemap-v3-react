import { pointerOwnedSelector } from '@app/store/selectors.js';
import { Text } from '@features/l10n/Text.js';
import { MapPin } from '@features/map/maplibre/overlays/MapPin.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useSwing } from '@features/map/maplibre/overlays/swing.js';
import { panToUncovered } from '@features/map/panToUncovered.js';
import { beamSvg } from '@shared/beamIcon.js';
import { sameLatLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import type { LatLon } from '@shared/types/common.js';
import { Layer, Marker, Source } from '@vis.gl/react-maplibre';
import type { Feature, LineString } from 'geojson';
import {
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FaCrosshairs, FaStreetView } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { panoramaGroundInk } from '../gradient.js';
import {
  panoramaLookAt,
  panoramaMoveViewpoint,
  panoramaSetAzimuth,
  panoramaSetRenderAz,
  panoramaSetSettings,
} from '../model/actions.js';
import { isFullTurn } from '../model/settingsReducer.js';
import { readTowards } from '../ray.js';
import {
  setPanoramaAim,
  usePanoramaAim,
  usePanoramaHover,
  usePanoramaView,
} from '../viewStore.js';
import { PanoramaProbeReadout, readoutOf } from './PanoramaProbeReadout.js';

const WEDGE_SIZE = 240;

const WEDGE_RADIUS = 110;

const WEDGE_OPACITY = 0.55;

/** How much narrower than the strip the view must be to get a wedge of its own. */
const VIEW_WEDGE_GAP_DEG = 2;

const GHOST_OPACITY = 0.45;

const SOURCE = 'fm-panorama';

const wedgeSvg = (
  fov: number,
  color: string,
  gradientId: string,
  grabbable: boolean,
) =>
  beamSvg(
    {
      halfAngle: fov / 2,
      size: WEDGE_SIZE,
      radius: WEDGE_RADIUS,
      color,
      innerStop: 0.1,
      innerOpacity: WEDGE_OPACITY,
      gradientId,
    },
    grabbable
      ? ' class="fm-beam-grab" style="pointer-events:all;cursor:grab"'
      : '',
  );

const line = (from: LatLon, to: LatLon): Feature<LineString> => ({
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [from.lon, from.lat],
      [to.lon, to.lat],
    ],
  },
});

/** `PanoramaResult` on the MapLibre map. */
export default function MaplibrePanoramaResult(): ReactElement | null {
  const dispatch = useDispatch();

  const viewpoint = useAppSelector((state) => state.panorama.viewpoint);

  const probe = useAppSelector((state) => state.panorama.probe);

  const render = useAppSelector((state) => state.panorama.render);

  const markColor = useAppSelector((state) =>
    panoramaGroundInk(
      state.panoramaSettings.groundColor,
      state.panoramaSettings.groundGradient,
    ),
  );

  const view = usePanoramaView();

  const aim = usePanoramaAim();

  const autoPan = useAppSelector((state) => state.panoramaSettings.autoPan);

  const fovDeg = useAppSelector((state) => state.panoramaSettings.fovDeg);

  const renderAz = useAppSelector((state) => state.panorama.renderAz);

  // Read in the gesture: re-attaching the swing's listeners would drop it.
  const autoPanRef = useRef(autoPan);

  autoPanRef.current = autoPan;

  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (probe) {
      panToUncovered(dispatch, probe, { ifHidden: true });
    }
  }, [dispatch, probe]);

  useEffect(() => () => setPanoramaAim(null), []);

  const readout = readoutOf(aim, probe);

  // A slice shows (and a swing stages) what the next render covers; a full
  // turn shows, and turns, the part on screen. See `PanoramaResult`.
  const staged = !isFullTurn(fovDeg);

  const fov = staged
    ? Math.round(fovDeg)
    : view === null
      ? null
      : Math.round(view.fov);

  const viewFov =
    staged && view !== null && view.fov < fovDeg - VIEW_WEDGE_GAP_DEG
      ? Math.round(view.fov)
      : null;

  // Click-through while a mode owns the pointer, as Leaflet's other features.
  const pointerOwned = useAppSelector(pointerOwnedSelector);

  const wedgeHtml = useMemo(
    () =>
      fov === null
        ? null
        : {
            __html: wedgeSvg(
              fov,
              markColor,
              'fm-panorama-wedge',
              !pointerOwned,
            ),
          },
    [fov, markColor, pointerOwned],
  );

  const viewWedgeHtml = useMemo(
    () =>
      viewFov === null
        ? null
        : {
            __html: wedgeSvg(
              viewFov,
              markColor,
              'fm-panorama-view-wedge',
              false,
            ),
          },
    [viewFov, markColor],
  );

  // What everything read out of the picture is measured from — not the pin,
  // which may since have been dragged elsewhere.
  const sightFrom = render?.viewpoint ?? null;

  const atRenderedViewpoint =
    render !== null &&
    viewpoint !== null &&
    sameLatLon(render.viewpoint, viewpoint);

  const eyeElevation = atRenderedViewpoint ? render.eyeElevation : null;

  // Only an aim of the strip swings it when there is a strip; dragging the mark
  // aims the viewer.
  const wedgeAzimuth = staged
    ? aim?.staged
      ? aim.azimuth
      : renderAz
    : (aim?.azimuth ?? view?.azimuth);

  // Swinging the wedge turns the viewer frame by frame through `viewStore`;
  // the store hears only the release.
  const wedgeRef = useSwing({
    from: sightFrom,
    onStart: () => {
      if (autoPanRef.current) {
        dispatch(panoramaSetSettings({ autoPan: false }));
      }
    },
    onMove: (azimuth) => setPanoramaAim({ azimuth, mark: null, staged }),
    onEnd: (azimuth) => {
      setPanoramaAim(null);

      if (azimuth !== null) {
        dispatch(
          staged ? panoramaSetRenderAz(azimuth) : panoramaSetAzimuth(azimuth),
        );
      }
    },
  });

  if (!viewpoint) {
    return null;
  }

  const markAt = probe && (aim?.mark?.at ?? probe);

  return (
    <>
      {sightFrom && markAt && (
        <SightLine id="probe" from={sightFrom} to={markAt} color={markColor} />
      )}

      {sightFrom && <HoverSight from={sightFrom} color={markColor} />}

      {wedgeHtml && sightFrom && wedgeAzimuth !== undefined && (
        <Wedge
          at={sightFrom}
          azimuth={wedgeAzimuth}
          html={wedgeHtml}
          innerRef={wedgeRef}
        />
      )}

      {/* Over the strip, without a grab shape: the strip under it is swung. */}
      {viewWedgeHtml && sightFrom && view && (
        <Wedge at={sightFrom} azimuth={view.azimuth} html={viewWedgeHtml} />
      )}

      {(dragging || !atRenderedViewpoint) && sightFrom && render && (
        <MapPin
          lat={sightFrom.lat}
          lon={sightFrom.lon}
          opacity={GHOST_OPACITY}
          icon={{ color: markColor, faIcon: <FaStreetView /> }}
          tooltip={<EyeElevation elevation={render.eyeElevation} />}
        />
      )}

      {/* Dragging stages the next place; Update renders it. */}
      <MapPin
        lat={viewpoint.lat}
        lon={viewpoint.lon}
        zIndex={1}
        icon={{ color: markColor, faIcon: <FaStreetView /> }}
        tooltip={
          eyeElevation === null ? undefined : (
            <EyeElevation elevation={eyeElevation} />
          )
        }
        onDragStart={() => setDragging(true)}
        onDragEnd={(at) => {
          setDragging(false);

          dispatch(panoramaMoveViewpoint(at));
        }}
      />

      {/* Dragged, the view turns to it as it moves, and the reading is taken
          again where it drops; `panoramaLookAt` may move it to the ridge that
          hides the place. */}
      {probe && render && (
        <MapPin
          lat={probe.lat}
          lon={probe.lon}
          zIndex={1}
          icon={{ color: markColor, faIcon: <FaCrosshairs /> }}
          tooltip={readout && <PanoramaProbeReadout probe={readout} />}
          dragTooltip
          // `panoramaLookAt` answers a drop with a new probe, maybe elsewhere.
          heldUntil={probe}
          onDragStart={() => {
            if (autoPanRef.current) {
              dispatch(panoramaSetSettings({ autoPan: false }));
            }
          }}
          onDrag={(at) => {
            const { azimuth, distance, seen } = readTowards(render, at);

            setPanoramaAim({
              azimuth,
              mark: {
                at,
                distance,
                seen: seen?.visible ? { iy: seen.iy, ele: seen.ele } : null,
              },
            });
          }}
          onDragEnd={(at) => {
            setPanoramaAim(null);

            dispatch(panoramaLookAt(at));
          }}
        />
      )}
    </>
  );
}

/** Lies on the ground and turns with the map, as the box handles do. */
function Wedge({
  at,
  azimuth,
  html,
  innerRef,
}: {
  at: LatLon;
  azimuth: number;
  html: { __html: string };
  innerRef?: Ref<HTMLDivElement>;
}): ReactElement {
  return (
    <Marker
      longitude={at.lon}
      latitude={at.lat}
      rotationAlignment="map"
      pitchAlignment="map"
      // Only the grab shape takes the pointer, not the whole square.
      style={{ pointerEvents: 'none' }}
    >
      <div
        ref={innerRef}
        style={{ transform: `rotate(${azimuth.toFixed(1)}deg)` }}
        dangerouslySetInnerHTML={html}
      />
    </Marker>
  );
}

function SightLine({
  id,
  from,
  to,
  color,
  faint,
}: {
  id: string;
  from: LatLon;
  to: LatLon;
  color: string;
  faint?: boolean;
}): ReactElement {
  const data = useMemo(() => line(from, to), [from, to]);

  return (
    <Source id={`${SOURCE}/${id}`} type="geojson" data={data}>
      <Layer
        id={`${SOURCE}/${id}`}
        type="line"
        beforeId={SLOTS.labels}
        paint={{
          'line-color': color,
          'line-width': faint ? 1 : 1.5,
          'line-opacity': faint ? 0.4 : 0.75,
          'line-dasharray': [5 / 1.5, 5 / 1.5],
        }}
      />
    </Source>
  );
}

/** Its own component: it follows the view under a resting mouse every frame. */
function HoverSight({
  from,
  color,
}: {
  from: LatLon;
  color: string;
}): ReactElement | null {
  const hover = usePanoramaHover();

  return (
    hover && (
      <>
        <SightLine id="hover" from={from} to={hover} color={color} faint />

        <MapPin
          lat={hover.lat}
          lon={hover.lon}
          opacity={0.65}
          icon={{ color, faIcon: <FaCrosshairs /> }}
        />
      </>
    )
  );
}

function EyeElevation({ elevation }: { elevation: number }): ReactNode {
  const nf = useNumberFormat({ maximumFractionDigits: 0 });

  return (
    <>
      <Text k="general.viewpoint" />: {nf.format(elevation)}{' '}
      <Text k="general.masl" />
    </>
  );
}
