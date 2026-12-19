import { useMessages } from '@features/l10n/l10nInjector.js';
import {
  isCompassSupported,
  subscribeCompass,
} from '@features/location/compass.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { angleDiff, clamp, mod } from '@shared/mathUtils.js';
import clsx from 'clsx';
import {
  type ReactElement,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FaCrosshairs } from 'react-icons/fa';
import { shallowEqual, useDispatch } from 'react-redux';
import { distanceAt, skylineRow } from '../depth.js';
import { candidateLabels, matchDoubted } from '../labels/fromPeaks.js';
import {
  type LabelAnchor,
  type LabelPlacement,
  layoutLabels,
  thinLabels,
} from '../labels/layout.js';
import type { PanoramaLabel } from '../labels/types.js';
import {
  panoramaSetAzimuth,
  panoramaSetProbe,
  panoramaSetSettings,
} from '../model/actions.js';
import type { PanoramaRenderInfo } from '../model/reducer.js';
import {
  isFullTurn,
  labelLayoutLimits,
  type SubLinePart,
  subLineOf,
} from '../model/settingsReducer.js';
import {
  clampPanoramaAzimuth,
  columnAt,
  groundElevation,
  groundPoint,
  panoramaSpanDeg,
  readAlong,
} from '../ray.js';
import type { PanoramaRenderData } from '../renderHolder.js';
import { horizonProfile, skylineAt } from '../sky/horizon.js';
import type { SkyTrack } from '../sky/useSky.js';
import { usePanoramaMessages } from '../translations/usePanoramaMessages.js';
import {
  setPanoramaHover,
  setPanoramaView,
  usePanoramaAim,
} from '../viewStore.js';
import classes from './Panorama.module.css';
import { PanoramaSky } from './PanoramaSky.js';

/** Matches `.label` in the stylesheet, which is what `measure` measures. */
const LABEL_FONT = '12px sans-serif';

const LINE_HEIGHT = 16;

/** Matches `.labelEle`, the height the elevation line adds to a label. */
const ELE_LINE_HEIGHT = 12;

/** Matches `.labelEle`, which is what the elevations are measured in. */
const ELE_FONT = '10px sans-serif';

/**
 * Shortest leader drawn. Long enough to read as a line pointing at something
 * rather than as a tick under the text, which is the whole job it has when
 * several names stand over one stretch of skyline.
 */
const MIN_LEADER = 16;

/** Matches `.compass`, whose strip the labels are kept out of. */
const COMPASS_HEIGHT = 24;

/** A full turn in a minute, which reads as looking around rather than spinning. */
const AUTO_PAN_DEG_PER_S = 6;

/**
 * Half that for a slice, which reverses: at the turning rate a short one is
 * back before the eye has followed it out.
 */
const SLICE_PAN_DEG_PER_S = 3;

/** How long it stands at an end before starting back. */
const SLICE_HOLD_MS = 1500;

/**
 * Roughly how long the view takes to close on where the phone points. Long
 * enough that a magnetometer's jitter reads as a still picture rather than a
 * shiver, short enough that turning to look at something arrives with the turn.
 */
const COMPASS_EASE_MS = 200;

/**
 * A magnetometer streams whether or not the device moves, so silence means the
 * sensor died or the permission went — at which point turning by itself is a
 * better answer than a picture frozen at the last bearing it heard.
 */
const COMPASS_STALE_MS = 3000;

/** Farther than this in a press and it was a drag, not a click. */
const CLICK_SLOP_PX = 4;

/** Room the distance readout needs before it has to flip to the other side. */
const READOUT_CLEARANCE_PX = 90;

/** How far in the view may go, whatever resolution the picture has. */
const MAX_ZOOM = 8;

/** How far left of the view a wrapped label may sit and still be worth drawing. */
const WRAP_MARGIN_PX = 200;

/** How still the turning must be before the bearing is written down. */
const SETTLE_MS = 500;

/**
 * The picked name, its leader and its mark. The marker's red lightened: the pin
 * sits on a map, this sits on forest and rock under a black shadow, where
 * `COLORS.normal` is too dark to read. Near enough to say "the same summit",
 * far enough to be legible.
 */
export const PICKED_INK = '#ff6a6a';

/** Side of the picked-place crosshair, in CSS pixels. */
const PICK_MARK_PX = 17;

/**
 * Halo width for that crosshair, in the icon's own 512-unit box — a hair over
 * one pixel at {@link PICK_MARK_PX}.
 */
const PICK_MARK_HALO = 36;

/** The same crosshair at the hovered place, before anything is pressed. */
const HOVER_MARK_OPACITY = 0.5;

/**
 * How far a summit the lift revealed is faded: it is drawn and named, but a
 * ridge stands between it and the eye. Matches `.revealed` in the stylesheet,
 * which fades the name itself.
 */
const REVEALED_OPACITY = 0.65;

let measureCtx: CanvasRenderingContext2D | null | undefined;

/**
 * Cached across renders by font and text, which measure the same for as long
 * as the page lives — the layout runs on every frame of a pan over the better
 * part of a thousand names.
 */
const measured = new Map<string, number>();

function measureText(text: string, font = LABEL_FONT): number {
  const key = `${font}|${text}`;

  const hit = measured.get(key);

  if (hit !== undefined) {
    return hit;
  }

  if (measureCtx === undefined) {
    measureCtx = document.createElement('canvas').getContext('2d');
  }

  if (measureCtx) {
    measureCtx.font = font;
  }

  // Roughly what the font comes out at, for a browser that gave us no context.
  const width = measureCtx?.measureText(text).width ?? text.length * 6.5;

  measured.set(key, width);

  return width;
}

/** A distance read off the picture, as a bearing and an image row. */
type HoverReading = { az: number; iy: number; distance: number };

/**
 * The reading a sample carries, or `null` where it found no terrain. Held as
 * bearing and row rather than as the pixel it was taken at, so it stays over
 * its own terrain while the view turns — which a press-set one has to survive.
 */
function hoverReading(sample: {
  az: number;
  iy: number;
  ground: { distance: number } | null;
}): HoverReading | null {
  return (
    sample.ground && {
      az: sample.az,
      iy: sample.iy,
      distance: sample.ground.distance,
    }
  );
}

/**
 * The map's crosshair, centred on `x`/`y`. Haloed like a label's anchor, as it
 * stands on rock and forest; `paintOrder` puts the halo behind the glyph.
 */
function PickMark({
  x,
  y,
  opacity,
}: {
  x: number;
  y: number;
  opacity?: number;
}): ReactElement {
  return (
    <FaCrosshairs
      x={x - PICK_MARK_PX / 2}
      y={y - PICK_MARK_PX / 2}
      size={PICK_MARK_PX}
      color={PICKED_INK}
      stroke="rgba(0, 0, 0, 0.6)"
      strokeWidth={PICK_MARK_HALO}
      paintOrder="stroke"
      opacity={opacity}
    />
  );
}

/** A pointer's place in the panel, in CSS pixels. */
type PanelPoint = { px: number; py: number };

function panelPoint(e: ReactPointerEvent): PanelPoint {
  const rect = e.currentTarget.getBoundingClientRect();

  return { px: e.clientX - rect.left, py: e.clientY - rect.top };
}

/**
 * What the readouts answer to: a resting mouse, re-read as the view moves, or
 * the last press of something that cannot hover.
 */
type Pointer =
  | ({ kind: 'mouse'; width: number; height: number } & PanelPoint)
  | { kind: 'press'; az: number; aimIy: number };

type Props = {
  render: PanoramaRenderInfo;
  data: PanoramaRenderData;
  width: number;
  height: number;
  /** Shared with the footer's times, so the day is worked out once. */
  skyTracks: SkyTrack[];
};

export function PanoramaView({
  render,
  data,
  width,
  height,
  skyTracks,
}: Props): ReactElement {
  const gm = useMessages();

  const m = usePanoramaMessages();

  const dispatch = useDispatch();

  const settings = useAppSelector((state) => state.panoramaSettings);

  const language = useAppSelector((state) => state.l10n.language);

  const storedAzimuth = useAppSelector((state) => state.panorama.azimuth);

  // What the mark in the picture answers to: a new viewpoint clears the mark on
  // the map while this picture is still up, and the two must go together.
  const probe = useAppSelector((state) => state.panorama.probe);

  /** Which name is picked, if the mark on the map came from one. */
  const pickedId = probe?.peak?.id ?? null;

  const marked = probe !== null;

  // The bearing lives here frame by frame and reaches the store once the
  // turning settles — every action writes the persisted state to localStorage,
  // so dispatching per frame would be sixty writes a second. Seeded from the
  // store, which is what a reloaded `panorama-az=` restores.
  const [azimuth, setAzimuth] = useState(storedAzimuth);

  const [zoom, setZoom] = useState(1);

  const [offsetY, setOffsetY] = useState(0);

  const [dragging, setDragging] = useState(false);

  /** A gesture past the click slop — a press alone hides nothing. */
  const [panning, setPanning] = useState(false);

  const [pointer, setPointer] = useState<Pointer | null>(null);

  /**
   * Where a press on the terrain landed, held as bearing and row like the
   * readout: the counterpart in the picture of the mark it leaves on the map.
   */
  const [picked, setPicked] = useState<{ az: number; iy: number } | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const nfDeg = useNumberFormat({
    style: 'unit',
    unit: 'degree',
    unitDisplay: 'narrow',
    maximumFractionDigits: 0,
  });

  // The unit written out, unlike the readout's bare figure: under a name on the
  // skyline there is nothing else to say what the number is.
  const nfEle = useNumberFormat({
    style: 'unit',
    unit: 'meter',
    unitDisplay: 'short',
    maximumFractionDigits: 0,
  });

  // Kilometres, and a decimal only while one is worth reading: at 120 km it
  // would be noise under a name.
  const nfDistNear = useNumberFormat({
    style: 'unit',
    unit: 'kilometer',
    unitDisplay: 'short',
    maximumFractionDigits: 1,
  });

  const nfDistFar = useNumberFormat({
    style: 'unit',
    unit: 'kilometer',
    unitDisplay: 'short',
    maximumFractionDigits: 0,
  });

  // The whole altitude band fits the panel to begin with. Zooming past the
  // image's own pixels magnifies rather than reveals, but it is still worth
  // having: it spreads a crowded skyline out, which brings more names with it,
  // and it is how one aims at a particular ridge. So the floor is a fixed
  // magnification, raised where the image has pixels the panel isn't showing.
  //
  // Never smaller than what makes the whole picture fill the width, either: a
  // full turn below that repeats and the same ridge is on screen twice, while
  // the names and the compass — which have one place per bearing — cover only
  // the first copy; a slice would run out into bare panel. A wide, low panel
  // therefore shows the whole width and scrolls vertically instead.
  const fitScale =
    height > 0 ? Math.max(height / render.height, width / render.width) : 1;

  const maxZoom = Math.max(MAX_ZOOM, 1 / fitScale);

  const scale = fitScale * clamp(zoom, 1, maxZoom);

  const degPerPx = render.stepDeg / scale;

  const spanPx = 360 / degPerPx;

  /** Whether the picture wraps; a slice has ends and stops at them. */
  const full = isFullTurn(render.fov);

  /** Degrees of horizon on screen, which is what the picture has to hold. */
  const viewDeg = width * degPerPx;

  // What can actually be looked at. `fitScale` keeps the panel from asking for
  // more degrees than the picture holds, so a slice always has somewhere to put
  // this; a full turn takes any bearing and it is the identity.
  const aimedAz = clampPanoramaAzimuth(render, azimuth, viewDeg);

  const azLeft = aimedAz - viewDeg / 2;

  // Degrees from the picture's left edge to the panel's, which is what the
  // background is offset by. A full turn repeats, so it needs no fold — the
  // offset may run off either side and land on the next copy.
  const relLeftDeg = full
    ? azLeft - render.azStart
    : clamp(
        angleDiff(azLeft, render.azStart),
        0,
        Math.max(0, panoramaSpanDeg(render) - viewDeg),
      );

  const maxOffsetY = Math.max(0, render.height - height / scale);

  const clampedOffsetY = Math.min(offsetY, maxOffsetY);

  // The picture is *drawn* rather than set as a background image. It arrives as
  // an `ImageBitmap` decoded off the main thread, and blitting the visible part
  // of it is work for the compositor — where a CSS background scaled down to
  // the panel is a decode and a resample the renderer does on its paint path,
  // which on a few megapixels of 10-bit AVIF is seconds of frozen tab.
  //
  // Before the paint, not after: the names and the compass move with the same
  // render, and a passive effect would leave the picture a frame behind them
  // for the length of every drag.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;

    const bitmap = data.bitmap;

    if (!canvas || !bitmap || width === 0 || height === 0) {
      return;
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return;
    }

    // The backing store is in device pixels, so a high-DPI panel is shown the
    // picture's own pixels rather than a scaled copy of a CSS-pixel one.
    const dpr = window.devicePixelRatio || 1;

    const bw = Math.round(width * dpr);

    const bh = Math.round(height * dpr);

    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;

      canvas.height = bh;
    }

    // `high` asks Chrome for a multi-pass resample, and a fit view is a 2–5×
    // downscale of several megapixels: the `drawImage` call itself records an
    // op and returns — which is why the span around it reads nothing — while
    // the resample happens at raster, inside the frame and on the main thread.
    // `medium` is a mip-based filter, a fraction of the cost and no worse than
    // the bitmap it samples from.
    ctx.imageSmoothingQuality = 'medium';

    ctx.clearRect(0, 0, bw, bh);

    // What of the picture is on screen, in its own pixels. `fitScale` keeps the
    // panel from asking for more of it than there is, bar the rounding.
    const sw = Math.min(width / scale, bitmap.width);

    const sh = Math.min(height / scale, bitmap.height - clampedOffsetY);

    if (sh <= 0) {
      return;
    }

    const dh = sh * scale * dpr;

    const left = relLeftDeg / render.stepDeg;

    // A full turn wraps, so the strip can start past the last column and run
    // into the first, which takes a second draw from column zero.
    const sx = full ? mod(left, bitmap.width) : left;

    const head = Math.min(sw, bitmap.width - sx);

    const dw = sw * scale * dpr;

    // The join is snapped to a device pixel: two antialiased edges meeting
    // mid-pixel each cover it only partly, and the panel shows through as a seam.
    const seamX = head < sw ? Math.round(head * scale * dpr) : dw;

    ctx.drawImage(bitmap, sx, clampedOffsetY, head, sh, 0, 0, seamX, dh);

    if (head < sw) {
      ctx.drawImage(
        bitmap,
        0,
        clampedOffsetY,
        sw - head,
        sh,
        seamX,
        0,
        dw - seamX,
        dh,
      );
    }
  }, [
    clampedOffsetY,
    data.bitmap,
    full,
    height,
    relLeftDeg,
    render.stepDeg,
    scale,
    width,
  ]);

  /** Where a bearing lands in the viewport, taking the 360° wrap either way. */
  const screenX = useCallback(
    (az: number): number => {
      // The short way round for a slice, so a bearing off its left edge comes
      // out a little negative — and clipped away — rather than a whole turn out
      // to the right.
      const x =
        (full ? mod(az - azLeft, 360) : angleDiff(az, azLeft)) / degPerPx;

      // Only what falls off the right edge is worth looking for on the left,
      // and only when the wrap brings it back within reach of the view. Testing
      // the turn's width instead would move everything at once wherever one
      // turn barely fills the panel — which is precisely the case a wide, low
      // panel is in.
      return full && x > width && x - spanPx > -WRAP_MARGIN_PX ? x - spanPx : x;
    },
    [azLeft, degPerPx, full, spanPx, width],
  );

  // What was last written down, so a bearing arriving from outside can be told
  // from this component's own echo of it coming back.
  const writtenRef = useRef(storedAzimuth);

  useEffect(() => {
    const timer = setTimeout(() => {
      writtenRef.current = aimedAz;

      dispatch(panoramaSetAzimuth(aimedAz));
    }, SETTLE_MS);

    return () => clearTimeout(timer);
  }, [aimedAz, dispatch]);

  // The map's wedge being swung: it turns the picture frame by frame without
  // touching the store — the gesture ending is what writes the bearing down,
  // and this component's own settle timer would have done it anyway.
  const aim = usePanoramaAim();

  // Not a staged one: that gesture is aiming the next render, and this picture
  // has no bearing outside its own ends to follow it to — it would only slam
  // against the near one and leave that behind as the view.
  useEffect(() => {
    if (aim && !aim.staged) {
      setAzimuth(aim.azimuth);
    }
  }, [aim]);

  // Where a gesture on the map is holding the mark, while it holds it: the row
  // the gesture already read, rather than the same column walked twice a frame.
  // The picture is turned to that bearing, so the crosshair rides the middle
  // of it and climbs towards the horizon as the mark is dragged away.
  const aimedAt = aim?.mark?.seen && {
    az: aim.azimuth,
    iy: aim.mark.seen.iy,
  };

  // A bearing set from the URL — a reload, or stepping through the history —
  // turns the view. Ignoring what this component itself wrote is what keeps a
  // settle mid-drag from snapping the picture back to where it was half a
  // second ago.
  useEffect(() => {
    if (Math.round(storedAzimuth) !== Math.round(writtenRef.current)) {
      writtenRef.current = storedAzimuth;

      setAzimuth(storedAzimuth);
    }
  }, [storedAzimuth]);

  // A press reading belongs to the picture it was taken from: `iy` is an image
  // row, and renders differ in height. Declared before the effect below, which
  // must run after it to put the mark back on the new picture.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the render's identity is the point
  useEffect(() => {
    setPicked(null);

    setPointer((p) => (p?.kind === 'press' ? null : p));
  }, [render.id]);

  // A mark named on the map — a place to look at — carries no row of its own,
  // so the mark is found rather than remembered: down the column at its bearing
  // to where the terrain stands at its distance. The place is already one this
  // picture can see, `panoramaLookAtProcessor` having moved it there, so the
  // search only has to say which row. One read out of the picture brings its
  // own row and keeps it. A named summit is left alone, its own anchor dot
  // being the mark.
  useEffect(() => {
    if (!probe || probe.peak) {
      return;
    }

    const iy =
      probe.iy ??
      readAlong(render, data.depth, probe.azimuth, probe.distance).seen?.iy;

    setPicked(iy === undefined ? null : { az: probe.azimuth, iy });
  }, [probe, data.depth, render]);

  // What the map's wedge follows. Its own store rather than Redux: the wedge
  // needs the field of view too, and that is nobody else's business.
  //
  // A hidden panel measures 0 wide — `Main` puts the panels away while a place
  // is being picked — and a zero field of view collapses the wedge to a sliver
  // on the very map being picked on. Keep the last real one.
  useEffect(() => {
    if (width > 0) {
      setPanoramaView({ azimuth: aimedAz, fov: viewDeg });
    }
  }, [aimedAz, viewDeg, width]);

  // Cleared on the way out only. Clearing it before every re-run instead would
  // leave the store's half-degree threshold nothing to compare against, so
  // every frame would notify twice and the throttle would never fire.
  useEffect(() => () => setPanoramaView(null), []);

  /** Where the device points, as a bearing and when it was last heard. */
  const compassRef = useRef<{ heading: number; at: number } | null>(null);

  // Only while the view is meant to be moving and has somewhere to move to, and
  // only where there is a magnetometer to ask — desktop Chrome exposes the
  // events with nothing behind them. On iOS the readings arrive only after the
  // permission the play button asks for, so until then this stays silent and
  // the view turns by itself.
  useEffect(() => {
    if (!settings.autoPan || !full || !isCompassSupported()) {
      compassRef.current = null;

      return;
    }

    return subscribeCompass(({ heading, at }) => {
      compassRef.current = { heading, at };
    });
  }, [settings.autoPan, full]);

  // Moves on its own until it is taken over by hand. Where the device can say
  // which way it is pointed the view follows that — a panorama held up at a
  // ridge should be looking at the ridge — and turning at a steady six degrees
  // a second is what to do when nothing knows any better.
  useEffect(() => {
    // `width === 0` says the panel is hidden — `Main` puts them away while a
    // place is being picked. Left running it turns the view at 60 fps into a
    // `display: none` box, re-laying out every peak label each frame, on the
    // phone the user is picking on.
    //
    if (!settings.autoPan || dragging || width === 0) {
      return;
    }

    let raf = 0;

    let last = performance.now();

    // A slice sweeps between its ends instead of turning: which way it is
    // going, and until when it is standing at the end it just reached.
    let dir = 1;

    let holdUntil = 0;

    const step = (now: number) => {
      const dt = now - last;

      last = now;

      const compass = compassRef.current;

      // A slice does not follow the device: it would hold every bearing outside
      // itself at one end, which reads as a picture stuck rather than as a view
      // that does not reach there. It sweeps between its ends instead.
      //
      // Reversing is a side effect, so it happens here rather than inside the
      // updater below — React may run an updater twice to surface impurity,
      // which would turn the sweep back round twice and never reverse it.
      if (!full) {
        if (now >= holdUntil) {
          const {
            azimuth: a,
            render: r,
            width: w,
            degPerPx: dpp,
          } = geomRef.current;

          // The ends: the middle of the slice, and how far the aim may stray
          // from it before the picture's edge reaches the viewport's. Zero once
          // the whole slice is on screen — nothing to sweep, so it stands still
          // rather than juddering in place.
          const span = panoramaSpanDeg(r);

          const middle = r.azStart + span / 2;

          const reach = Math.max(0, (span - w * dpp) / 2);

          const next =
            angleDiff(a, middle) + (dir * SLICE_PAN_DEG_PER_S * dt) / 1000;

          if (Math.abs(next) >= reach) {
            dir = -dir;

            holdUntil = now + SLICE_HOLD_MS;

            setAzimuth(mod(middle + Math.sign(next) * reach, 360));
          } else {
            setAzimuth(mod(middle + next, 360));
          }
        }

        raf = requestAnimationFrame(step);

        return;
      }

      setAzimuth((a) =>
        compass && now - compass.at < COMPASS_STALE_MS
          ? mod(
              a +
                angleDiff(compass.heading, a) *
                  Math.min(1, dt / COMPASS_EASE_MS),
              360,
            )
          : mod(a + (AUTO_PAN_DEG_PER_S * dt) / 1000, 360),
      );

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);

    return () => cancelAnimationFrame(raf);
  }, [settings.autoPan, dragging, full, width]);

  // The geometry a zoom has to work back from, kept where an event handler can
  // read it without being torn down and rebuilt on every frame of a pan.
  const geomRef = useRef({
    azimuth: aimedAz,
    zoom,
    offsetY: clampedOffsetY,
    scale,
    degPerPx,
    fitScale,
    maxZoom,
    width,
    height,
    render,
    stepDeg: render.stepDeg,
    renderHeight: render.height,
  });

  useEffect(() => {
    geomRef.current = {
      azimuth: aimedAz,
      zoom,
      offsetY: clampedOffsetY,
      scale,
      degPerPx,
      fitScale,
      maxZoom,
      width,
      height,
      render,
      stepDeg: render.stepDeg,
      renderHeight: render.height,
    };
  });

  /**
   * Zooms about a point, leaving whatever is under it where it is — the bearing
   * at that column and the image row at that line both come out unmoved, so the
   * view closes in on what was aimed at rather than on the middle of the panel.
   */
  const zoomAt = useCallback((px: number, py: number, factor: number) => {
    const g = geomRef.current;

    const nextZoom = clamp(g.zoom * factor, 1, g.maxZoom);

    if (nextZoom === g.zoom) {
      return;
    }

    const nextScale = g.fitScale * nextZoom;

    const nextDegPerPx = g.stepDeg / nextScale;

    const azAt = g.azimuth + (px - g.width / 2) * g.degPerPx;

    const rowAt = g.offsetY + py / g.scale;

    // Zooming out of a slice widens what the panel asks for, so the bearing has
    // to come back inside what is left to look at.
    const nextAzimuth = clampPanoramaAzimuth(
      g.render,
      azAt - (px - g.width / 2) * nextDegPerPx,
      g.width * nextDegPerPx,
    );

    const nextOffsetY = clamp(
      rowAt - py / nextScale,
      0,
      Math.max(0, g.renderHeight - g.height / nextScale),
    );

    // Written back here rather than left to the effect that refreshes it after
    // the commit. A pinch reports several moves per rendered frame, and each
    // one reading the same stale zoom makes the steps overwrite instead of
    // compounding — a wide pinch then zooms only as far as its last pair of
    // events, which is most of the gesture thrown away.
    geomRef.current = {
      ...g,
      zoom: nextZoom,
      scale: nextScale,
      degPerPx: nextDegPerPx,
      azimuth: nextAzimuth,
      offsetY: nextOffsetY,
    };

    setZoom(nextZoom);

    setAzimuth(nextAzimuth);

    setOffsetY(nextOffsetY);
  }, []);

  // Not through React's handler: it registers wheel passively, so the page
  // would scroll as well as the view zooming.
  useEffect(() => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();

      const rect = el.getBoundingClientRect();

      zoomAt(
        e.clientX - rect.left,
        e.clientY - rect.top,
        e.deltaY < 0 ? 1.25 : 1 / 1.25,
      );
    };

    el.addEventListener('wheel', onWheel, { passive: false });

    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());

  /** Distance between the two fingers on the previous move, while pinching. */
  const pinchRef = useRef<number | null>(null);

  const travelRef = useRef(0);

  /** Whether this gesture has already taken the view over. */
  const stoppedRef = useRef(false);

  /** Whether a second finger ever joined, which makes the gesture a pinch. */
  const pinchedRef = useRef(false);

  const handlePointerDown = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);

    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Only the first finger starts a gesture. Zeroing on the second one too
    // would hand a pinch a fresh travel budget, and the lift at the end of it
    // would then read as a press on whatever the last finger was over.
    if (pointers.current.size > 1) {
      pinchedRef.current = true;
    } else {
      travelRef.current = 0;

      stoppedRef.current = false;

      pinchedRef.current = false;
    }

    // A finger on a hybrid device speaks over a mouse left resting.
    if (e.pointerType !== 'mouse') {
      setPointer((p) => (p?.kind === 'mouse' ? null : p));
    }

    setDragging(true);
  };

  /**
   * What a pointer is aimed at: where in the panel it is, and where its line of
   * sight meets the terrain — `null` ground where none is read, and no sample
   * at all when the render came without a distance buffer.
   */
  const sampleAt = useCallback(
    ({ px, py }: PanelPoint) => {
      if (!data.depth) {
        return null;
      }

      const az = azLeft + px * degPerPx;

      const ix = columnAt(render, az);

      // The pointer is past the end of a slice — its very edge column, or the
      // sliver of panel a rounded width leaves over.
      if (ix === null) {
        return null;
      }

      // Clamped off the last row: at the very bottom of the frame `py / scale`
      // lands exactly on the row past the end, which reads as no data at all.
      const aimIy = Math.min(
        clampedOffsetY + py / scale,
        render.height - 0.001,
      );

      const onSky = distanceAt(data.depth, ix, aimIy) === null;

      const top = onSky ? skylineRow(data.depth, ix) : null;

      // Sky above a skyline in view reads as that skyline, the farthest thing
      // there and otherwise a hard target at the picture's top.
      const snap =
        top !== null &&
        aimIy < top &&
        (top + 0.5 - clampedOffsetY) * scale <= height;

      const iy = snap ? top + 0.5 : aimIy;

      const distance = distanceAt(data.depth, ix, iy);

      return {
        // The bearing and the image row, not the pixel they were read at: the
        // picture moves under a readout that outlives the gesture, and these
        // are what put it back over the terrain it measured.
        az,
        iy,
        /** The row under the pointer itself, which the sky readout aims at. */
        aimIy,
        onSky,
        ground:
          distance === null
            ? null
            : {
                ...groundPoint(render.viewpoint, az, distance),
                distance,
                azimuth: mod(az, 360),
              },
      };
    },
    [azLeft, clampedOffsetY, data.depth, degPerPx, height, render, scale],
  );

  useEffect(() => () => setPanoramaHover(null), []);

  const handlePointerMove = (e: ReactPointerEvent) => {
    const previous = pointers.current.get(e.pointerId);

    if (previous) {
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const points = [...pointers.current.values()];

      if (points.length >= 2) {
        const [a, b] = points as [
          { x: number; y: number },
          { x: number; y: number },
        ];

        const distance = Math.hypot(a.x - b.x, a.y - b.y);

        // Against the previous frame rather than the start of the gesture, so
        // the zoom follows the fingers about as they move — the midpoint is
        // what stays put, which is what a pinch means.
        if (pinchRef.current) {
          const rect = e.currentTarget.getBoundingClientRect();

          zoomAt(
            (a.x + b.x) / 2 - rect.left,
            (a.y + b.y) / 2 - rect.top,
            distance / pinchRef.current,
          );
        }

        pinchRef.current = distance;

        setPanning(true);
      } else {
        const dx = e.clientX - previous.x;

        const dy = e.clientY - previous.y;

        travelRef.current += Math.abs(dx) + Math.abs(dy);

        // Only once it is a drag: a press that goes nowhere is asking a
        // distance, not steering.
        if (travelRef.current > CLICK_SLOP_PX) {
          setPanning(true);

          // Turning it by hand stops auto-pan, as the stop button does. Latched
          // in a ref: the setting is a render behind, and each extra dispatch
          // writes the persisted state to localStorage.
          if (!stoppedRef.current && settings.autoPan) {
            stoppedRef.current = true;

            dispatch(panoramaSetSettings({ autoPan: false }));
          }
        }

        setAzimuth((a) =>
          clampPanoramaAzimuth(render, a - dx * degPerPx, viewDeg),
        );

        setOffsetY((o) => clamp(o - dy / scale, 0, maxOffsetY));
      }

      return;
    }

    // Hovering is a mouse's and a pen's; a finger says what it wants by
    // pressing, and `endPointer` answers that. A touch does reach here — one
    // that started on a label is never registered, and its moves still bubble
    // — and left to set a readout it could never clear one: its `pointerup`
    // finds nothing to end, and `pointerleave` is exactly what a finger
    // lifting fires.
    if (e.pointerType === 'touch') {
      return;
    }

    setPointer({ kind: 'mouse', ...panelPoint(e), width, height });
  };

  const endPointer = (e: ReactPointerEvent) => {
    // A press that started on a label never became a pan, and must not be
    // read as a press on the terrain behind it either.
    if (!pointers.current.delete(e.pointerId)) {
      return;
    }

    if (pointers.current.size < 2) {
      pinchRef.current = null;
    }

    if (pointers.current.size > 0) {
      return;
    }

    setDragging(false);

    setPanning(false);

    // A cancelled pointer — a system gesture, palm rejection — neither pressed
    // nor rests anywhere.
    if (e.type === 'pointercancel') {
      return;
    }

    // A press that went nowhere asks what is there, rather than turning the
    // view: the distance buffer says how far, which with the bearing is a
    // place on the map. A pinch is not that, however still the fingers were:
    // its own branch never counts travel, so without this the lift ending a
    // zoom would mark and measure wherever the last finger sat.
    if (travelRef.current <= CLICK_SLOP_PX && !pinchedRef.current) {
      const sample = sampleAt(panelPoint(e));

      if (sample) {
        const mark = sample.ground && {
          ...sample.ground,
          iy: sample.iy,
          ele: groundElevation(render, sample.iy, sample.ground.distance),
        };

        // Sky with no skyline in view to stand for it leaves the mark alone.
        if (mark) {
          dispatch(panoramaSetProbe(mark));

          setPicked({ az: sample.az, iy: sample.iy });
        }

        // A finger, or a pen that cannot hover, has no hover to say the
        // distance, so the press has to say it as well as mark it.
        if (e.pointerType !== 'mouse') {
          setPointer({ kind: 'press', az: sample.az, aimIy: sample.aimIy });
        }
      }
    } else if (e.pointerType !== 'touch') {
      // A drag can end outside, with no `pointerleave` guaranteed after it.
      const point = panelPoint(e);

      setPointer(
        point.px >= 0 &&
          point.py >= 0 &&
          point.px <= width &&
          point.py <= height
          ? { kind: 'mouse', ...point, width, height }
          : null,
      );
    }
  };

  /**
   * Pressing a name marks its summit on the map and carries the summit itself
   * along, which is what the marker's tooltip, the panel's footer and the
   * label's own selected colour are all drawn from — one picked thing, said in
   * the three places one might be looking.
   *
   * The mark is the same one a press on the terrain leaves — crosshair, line of
   * sight, the map centred on it where it would be off screen — so a named
   * summit and a ridge pointed at read alike.
   */
  const pickLabel = (label: PanoramaLabel) => {
    // A named summit wears its own anchor dot in the picked ink, so the
    // crosshair a terrain press left would be a second mark for one place.
    setPicked(null);

    // Pressing the picked one again lets it go, which a highlighted name
    // invites.
    if (label.id === pickedId) {
      dispatch(panoramaSetProbe(null));

      return;
    }

    dispatch(
      panoramaSetProbe({
        lat: label.lat,
        lon: label.lon,
        distance: label.distance,
        azimuth: label.azimuth,
        peak: { id: label.id, name: label.name, ele: label.ele },
      }),
    );
  };

  const screenY = useCallback(
    (altitude: number) =>
      ((render.altMax - altitude) / render.stepDeg - clampedOffsetY) * scale,
    [clampedOffsetY, render.altMax, render.stepDeg, scale],
  );

  const skyline = useCallback(
    (az: number) =>
      data.depth
        ? skylineAt(render, horizonProfile(render, data.depth), az)
        : null,
    [data.depth, render],
  );

  const anchor = useCallback(
    (label: PanoramaLabel): LabelAnchor | null => {
      const y = (label.y - clampedOffsetY) * scale;

      return y < 0 || y > height ? null : { x: screenX(label.azimuth), y };
    },
    [clampedOffsetY, height, scale, screenX],
  );

  // The crosshair put back over its own terrain as the view turns, the same way
  // the readout is. Gone with the mark on the map, whoever cleared it.
  const pickedAt = useMemo(() => {
    // While the mark is being dragged it is the only thing the crosshair reads,
    // and over ground the picture cannot see it answers to nothing: the place
    // it was dragged from is not where the hand is, and drawing it there would
    // say the mark had gone back.
    const at = aim?.mark ? aimedAt : picked;

    return at && marked
      ? {
          x: screenX(at.az),
          y: (at.iy - clampedOffsetY) * scale,
        }
      : null;
  }, [aim?.mark, aimedAt, clampedOffsetY, marked, picked, scale, screenX]);

  const weighting = useMemo(
    () => ({
      hazeKm: settings.labelHazeKm,
      distanceWeight: settings.labelDistanceWeight,
      prominenceWeight: settings.prominenceWeight,
    }),
    [
      settings.labelHazeKm,
      settings.labelDistanceWeight,
      settings.prominenceWeight,
    ],
  );

  const filters = useMemo(
    () => ({
      minDominance: settings.minDominance,
      showRevealed: settings.showRevealedLabels,
    }),
    [settings.minDominance, settings.showRevealedLabels],
  );

  // Which summits count at all, best first — the weighting moves both, so it is
  // worked out here rather than kept on the render.
  const candidates = useMemo(
    () => candidateLabels(render.labels, weighting, filters),
    [render.labels, filters, weighting],
  );

  const limits = useMemo(
    () => labelLayoutLimits(settings.labelDensity),
    [settings.labelDensity],
  );

  // Which summits get a name. Turning the view must not change the answer, so
  // the pitch is converted to degrees of horizon and applied to every candidate
  // — not to the ones on screen. The zoom is in it because a magnified view
  // spreads the skyline out, which is what reveals more names.
  const named = useMemo(
    () =>
      limits
        ? // Four names across the view however narrow the panel is; a busiest
          // step with no pitch at all thins nothing.
          thinLabels(
            candidates,
            Math.min(limits.pitchPx ?? 0, width / 4) * degPerPx,
          )
        : [],
    [candidates, degPerPx, limits, width],
  );

  // What each summit's second line says, worked out once per set of names
  // rather than per frame: formatting a number is dear, and the layout below
  // asks for every one of them on every frame of a pan.
  const subLine = useAppSelector(
    (state) => subLineOf(state.panoramaSettings),
    shallowEqual,
  );

  const subAbbr = m?.labels.subLineAbbr;

  const subTexts = useMemo(() => {
    const texts = new Map<string, string>();

    if (!subLine.length) {
      return texts;
    }

    // `null` where the summit has no figure: the part is left out, not zeroed.
    // The lettered ones wait for their letters, or they'd pass for elevations.
    const lettered = (
      label: PanoramaLabel,
      letter: string | undefined,
      value: string | undefined,
    ) =>
      value === undefined || letter === undefined
        ? null
        : `${letter} ${matchDoubted(label) ? '~' : ''}${value}`;

    const format: Record<SubLinePart, (label: PanoramaLabel) => string | null> =
      {
        ele: (label) => (label.ele === null ? null : nfEle.format(label.ele)),
        distance: (label) =>
          (label.distance < 10_000 ? nfDistNear : nfDistFar).format(
            label.distance / 1000,
          ),
        prominence: (label) =>
          lettered(
            label,
            subAbbr?.prominence,
            label.prominence === undefined
              ? undefined
              : nfEle.format(label.prominence),
          ),
        isolation: (label) =>
          lettered(
            label,
            subAbbr?.isolation,
            label.isolation === undefined
              ? undefined
              : formatDistance(label.isolation, language),
          ),
      };

    for (const label of named) {
      const parts = subLine
        .map((part) => format[part](label))
        .filter((text) => text !== null);

      if (parts.length) {
        texts.set(label.id, parts.join(' · '));
      }
    }

    return texts;
  }, [named, nfEle, nfDistNear, nfDistFar, subAbbr, subLine, language]);

  const labelHeight = subLine.length
    ? LINE_HEIGHT + ELE_LINE_HEIGHT
    : LINE_HEIGHT;

  // No `limits` guard of its own: `named` is already empty without them.
  const placements = useMemo(
    (): LabelPlacement[] =>
      layoutLabels(named, {
        anchor,
        // The wider of the two lines: both are centred on the subject, so
        // that is the box the neighbours have to be kept out of.
        measure: (label) => {
          const sub = subTexts.get(label.id);

          return Math.max(
            measureText(label.name),
            sub ? measureText(sub, ELE_FONT) : 0,
          );
        },
        viewportWidth: width,
        lineHeight: LINE_HEIGHT,
        labelHeight,
        minLeader: MIN_LEADER,
        minTop: COMPASS_HEIGHT + 2,
        maxClimb: limits?.maxClimbPx ?? 0,
      }),
    [anchor, subTexts, labelHeight, limits, named, width],
  );

  // Derived rather than stored, so it follows the view moving under a resting
  // mouse. Nothing over a name, where a press picks the summit instead.
  const mouse = pointer?.kind === 'mouse' ? pointer : null;

  const mouseSample = useMemo(() => {
    if (
      !mouse ||
      panning ||
      // TODO: a resize under a still mouse drops the hover until it moves.
      mouse.width !== width ||
      mouse.height !== height ||
      placements.some(
        (p) =>
          mouse.px >= p.left &&
          mouse.px <= p.left + p.width &&
          mouse.py >= p.top &&
          mouse.py <= p.top + labelHeight,
      )
    ) {
      return null;
    }

    return sampleAt(mouse);
  }, [height, labelHeight, mouse, panning, placements, sampleAt, width]);

  // The map follows the pointer; the press is what leaves a mark behind.
  useEffect(() => {
    setPanoramaHover(mouseSample?.ground ?? null);
  }, [mouseSample]);

  const press = pointer?.kind === 'press' ? pointer : null;

  // A press's distance is said at the mark itself, so it moves, goes and is
  // replaced exactly as the mark is.
  const hover = mouse
    ? mouseSample && hoverReading(mouseSample)
    : press && picked && probe && !aim?.mark
      ? { az: picked.az, iy: picked.iy, distance: probe.distance }
      : null;

  /** Which point of the sky paths to read out. */
  const skyAim = mouse
    ? mouseSample && { az: mouseSample.az, iy: mouseSample.aimIy }
    : press && { az: press.az, iy: press.aimIy };

  /** Hidden over terrain, where the faint crosshair stands in for it. */
  const cursorClass =
    mouseSample && (mouseSample.onSky ? classes.overSky : classes.overTerrain);

  // Put back where its terrain now is: a press-set one outlives the gesture,
  // and the view keeps turning under it.
  const hoverAt = hover && {
    x: screenX(hover.az),
    y: (hover.iy - clampedOffsetY) * scale,
    distance: hover.distance,
  };

  // Every label the strip can carry, worked out once per language: the eight
  // compass points and a degree figure at each of the other multiples of ten.
  // The strip is redrawn on every frame of a pan, and formatting a number is
  // dear enough that doing it for thirty visible ticks sixty times a second is
  // most of what drawing the strip costs.
  const tickLabels = useMemo(() => {
    const names = [
      gm?.cardinals.n,
      gm?.cardinals.ne,
      gm?.cardinals.e,
      gm?.cardinals.se,
      gm?.cardinals.s,
      gm?.cardinals.sw,
      gm?.cardinals.w,
      gm?.cardinals.nw,
    ];

    // Indexed by fives so the strip can look a bearing up directly, but only
    // the ones it draws are filled: the sieve below takes multiples of ten and
    // of forty-five, and nothing else is ever asked for.
    return Array.from({ length: 72 }, (_, i) => {
      const at = i * 5;

      return at % 45 === 0
        ? (names[at / 45] ?? '')
        : at % 10 === 0
          ? nfDeg.format(at)
          : '';
    });
  }, [gm, nfDeg]);

  const ticks = useMemo(() => {
    const out: { deg: number; x: number; text: string; cardinal: boolean }[] =
      [];

    // Stepped by five and sieved, because the two series the strip wants don't
    // nest: every ten degrees, and the eight compass points at multiples of
    // forty-five. Walking in tens alone lands on a multiple of 45 only at the
    // multiples of 90, so NE, SE, SW and NW would never be named at all.
    const first = Math.ceil(azLeft / 5) * 5;

    for (let deg = first; deg < azLeft + width * degPerPx; deg += 5) {
      const at = mod(deg, 360);

      const cardinal = at % 45 === 0;

      if (!cardinal && at % 10 !== 0) {
        continue;
      }

      out.push({
        deg,
        x: screenX(at),
        text: tickLabels[at / 5] ?? '',
        cardinal,
      });
    }

    return out;
  }, [azLeft, degPerPx, screenX, tickLabels, width]);

  return (
    <div
      className={clsx(
        classes.viewport,
        'fm-panorama',
        panning ? classes.grabbing : cursorClass,
      )}
      ref={viewportRef}
      style={{ width, height }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      // A touch pointer ceases to exist when the finger lifts, which fires this
      // straight after the press that set the readout. Only a pointer that can
      // actually leave takes the readout with it.
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') {
          setPointer((p) => (p?.kind === 'mouse' ? null : p));
        }
      }}
    >
      <canvas ref={canvasRef} className={classes.image} />

      {/* Each leader is drawn twice, dark under light, the way the names carry
          a shadow: a pale line alone disappears against the sky, which is
          exactly where most of them run. A summit the lift revealed fades its
          whole mark, the same as its name. */}
      <svg className={classes.overlay}>
        {skyTracks.length > 0 && (
          <PanoramaSky
            tracks={skyTracks}
            screenX={screenX}
            screenY={screenY}
            width={width}
            altMin={render.altMin}
            aim={
              skyAim && !panning
                ? {
                    azimuth: skyAim.az,
                    altitude: render.altMax - skyAim.iy * render.stepDeg,
                    band: [
                      render.altMax -
                        (clampedOffsetY + height / scale) * render.stepDeg,
                      render.altMax - clampedOffsetY * render.stepDeg,
                    ],
                  }
                : null
            }
            skyline={skyline}
          />
        )}

        {placements.map((p) => (
          <g
            key={p.label.id}
            opacity={p.label.revealed ? REVEALED_OPACITY : undefined}
          >
            <line
              x1={p.anchor.x}
              y1={p.anchor.y}
              x2={p.anchor.x}
              y2={p.top + labelHeight}
              stroke="rgba(0, 0, 0, 0.5)"
              strokeWidth={3}
            />

            <line
              x1={p.anchor.x}
              y1={p.anchor.y}
              x2={p.anchor.x}
              y2={p.top + labelHeight}
              stroke={p.label.id === pickedId ? PICKED_INK : '#fff'}
              strokeWidth={1}
            />

            <circle
              cx={p.anchor.x}
              cy={p.anchor.y}
              r={2}
              fill={p.label.id === pickedId ? PICKED_INK : '#fff'}
              stroke="rgba(0, 0, 0, 0.5)"
              strokeWidth={1}
            />
          </g>
        ))}

        {/* Faint where a mouse press would land, solid where one did. */}
        {mouse && hoverAt && (
          <PickMark x={hoverAt.x} y={hoverAt.y} opacity={HOVER_MARK_OPACITY} />
        )}

        {pickedAt && <PickMark x={pickedAt.x} y={pickedAt.y} />}
      </svg>

      {placements.map((p) => (
        <button
          key={p.label.id}
          type="button"
          className={clsx(classes.label, p.label.revealed && classes.revealed)}
          // Colour alone marks the picked one. Bold would be the obvious
          // second signal and is the wrong one: the layout packed this name
          // against a width measured in the regular face, so a bolder one runs
          // over the neighbour the layout kept clear of it.
          style={{
            left: p.left,
            top: p.top,
            ...(p.label.id === pickedId ? { color: PICKED_INK } : {}),
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => pickLabel(p.label)}
        >
          {p.label.name}

          {/* A summit the terrain model had no height for keeps its one line;
              the box was laid out for two either way, which costs nothing but
              a little air above it. */}
          {subTexts.has(p.label.id) && (
            <span className={classes.labelEle}>{subTexts.get(p.label.id)}</span>
          )}
        </button>
      ))}

      <div className={classes.compass}>
        {ticks.map((tick) => (
          <div
            key={tick.deg}
            className={clsx(classes.tick, tick.cardinal && classes.cardinal)}
            style={{ left: tick.x }}
          >
            {tick.text}
          </div>
        ))}
      </div>

      {hoverAt && !panning && (
        // Flipped to the other side of the pointer near an edge: the viewport
        // clips what leaves it, so a readout sitting below the cursor simply
        // vanishes along the bottom of the picture.
        <div
          className={classes.readout}
          style={{
            left: hoverAt.x,
            top: hoverAt.y,
            transform: `translate(${
              hoverAt.x > width - READOUT_CLEARANCE_PX
                ? 'calc(-100% - 8px)'
                : '8px'
            }, ${
              hoverAt.y > height - LINE_HEIGHT - 12
                ? 'calc(-100% - 8px)'
                : '8px'
            })`,
          }}
        >
          {formatDistance(hoverAt.distance, language)}
        </div>
      )}
    </div>
  );
}
