import { duringProgrammaticMove } from '@features/map/moveOrigin.js';
import type { Map as RawMap } from 'maplibre-gl';

// Wheel pixels a step takes: a mouse notch is more, a trackpad's small deltas
// add up to it.
const PX_PER_STEP = 50;

// A line-mode delta (Firefox's mouse wheel) in pixels.
const PX_PER_LINE = 40;

const DURATION_MS = 200;

export type WheelSteps = {
  /** The step a wheel takes, in MapLibre's zoom. */
  step: number;
  /** Where the step grid sits off whole MapLibre levels. */
  offset: number;
  minZoom: number;
  maxZoom: number;
};

/**
 * Replaces MapLibre's wheel zoom with one for a grid shifted off whole levels,
 * which MapLibre's `zoomSnap` can't snap to: a step a notch, in one ease around
 * the pointer, notches during the ease adding up as MapLibre's do. Returns the
 * undo.
 *
 * TODO drop for `zoomSnapOffset` once MapLibre has it, with `handleMoveEnd`'s
 * re-snap: https://github.com/maplibre/maplibre-gl-js/issues/9304
 */
export function attachSteppedWheelZoom(
  map: RawMap,
  steps: () => WheelSteps,
): () => void {
  const container = map.getCanvasContainer();

  let pending = 0;

  // Where the wheel's ease is headed, so notches during it add up from there;
  // forgotten when it ends, so another move's notch starts from the map.
  let target: number | undefined;

  // While `easeTo` starts, ending the wheel's ease before it.
  let starting = false;

  function onMoveEnd() {
    if (!starting) {
      target = undefined;
    }
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();

    pending -=
      e.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? e.deltaY * PX_PER_LINE
        : e.deltaY;

    if (Math.abs(pending) < PX_PER_STEP) {
      return;
    }

    const direction = Math.sign(pending);

    pending = 0;

    const { step, offset, minZoom, maxZoom } = steps();

    const level = ((target ?? map.getZoom()) - offset) / step;

    // From the grid step behind the zoom, so a zoom between steps goes to the
    // next one.
    const from =
      direction > 0 ? Math.floor(level + 1e-6) : Math.ceil(level - 1e-6);

    target = Math.min(
      maxZoom,
      Math.max(minZoom, (from + direction) * step + offset),
    );

    const rect = container.getBoundingClientRect();

    const around = map.unproject([e.clientX - rect.left, e.clientY - rect.top]);

    // Cutting off the ease still running fires its `moveend` mid-way, which
    // must not be taken for a gesture that ended off the grid.
    // The wheel event rides along, so the zoom counts as the user's gesture
    // (it ends GPS following as MapLibre's own wheel zoom does).
    starting = true;

    try {
      duringProgrammaticMove(() =>
        map.easeTo(
          { zoom: target, around, duration: DURATION_MS },
          { originalEvent: e },
        ),
      );
    } finally {
      starting = false;
    }

    // Reduced motion ends the ease at once, its `moveend` taken for the app's.
    if (!map.isMoving()) {
      map.fire('moveend', { originalEvent: e });
    }
  }

  map.scrollZoom.disable();

  container.addEventListener('wheel', onWheel, { passive: false });

  map.on('moveend', onMoveEnd);

  return () => {
    container.removeEventListener('wheel', onWheel);

    map.off('moveend', onMoveEnd);

    map.scrollZoom.enable();
  };
}
