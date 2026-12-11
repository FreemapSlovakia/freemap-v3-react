import { formatDistance } from '@shared/distanceFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { LatLon } from '@shared/types/common.js';
import { bearing } from '@turf/bearing';
import { distance } from '@turf/distance';
import { type ReactElement, useState } from 'react';
import { createPortal } from 'react-dom';
import classes from './BearingLine.module.css';

const CROSSHAIR_SIZE = 40;

/** Clear of the crosshair's outer ring, so the line starts beside it. */
const CROSSHAIR_CLEARANCE_PX = 20;

/** Likewise clear of the located dot at the far end. */
const DOT_CLEARANCE_PX = 13;

const CLEARANCE_PX = CROSSHAIR_CLEARANCE_PX + DOT_CLEARANCE_PX;

/**
 * Nearer than this the crosshair sits on the located dot, where the line has no
 * direction left to show and its readout nothing to say — which is the whole of
 * the time the map is following the position, so the display simply stays away
 * until the map is panned off it. Measured from the clearances, since below
 * those there is no line left to draw at all.
 */
const SHOW_GAP_PX = CLEARANCE_PX + 16;

/**
 * Hysteresis, because a fix wanders by a few metres even standing still, and at
 * a close zoom those metres straddle the threshold: appearing and vanishing
 * once a second is worse than waiting a little longer to leave.
 */
const HIDE_GAP_PX = CLEARANCE_PX + 4;

type Point = { x: number; y: number };

type Props = {
  /** The map's container, which the overlay covers. */
  container: HTMLElement;
  size: Point;
  /** The located position, on screen. */
  positionPoint: Point;
  position: LatLon;
  /** What the middle of the screen shows. */
  center: LatLon;
  /**
   * Fades the line and the readout with the age of the fix, as the rest of the
   * located display does. The crosshair is exempt: it marks the middle of the
   * screen, which is as true of a minute-old fix as of a fresh one.
   */
  opacity: number;
  /** While the far end can't be placed honestly (Leaflet's zoom animation). */
  hideLine?: boolean;
};

/**
 * How far away what the map is looking at is, and which way to walk to reach
 * it: a crosshair in the middle of the screen, a dotted line to the located
 * position, and the distance and bearing along it. Each engine measures the
 * points (`BearingLine`, `MaplibreBearingLine`).
 *
 * The bearing is measured at the fix, pointing at the crosshair — the heading
 * to steer, and the only one comparable with the heading beam, which is drawn
 * at the same point and says which way the user currently faces. Distance is
 * the same either way round.
 *
 * Drawn in screen space over the map container: the crosshair belongs to the
 * screen, not to the ground under it.
 */
export function BearingLineHud({
  container,
  size,
  positionPoint,
  position,
  center,
  opacity,
  hideLine,
}: Props): ReactElement {
  const language = useAppSelector((state) => state.l10n.language);

  const [shown, setShown] = useState(false);

  // The middle of the container is the centre by definition, and is where the
  // stylesheet puts the crosshair.
  const centerPoint = { x: size.x / 2, y: size.y / 2 };

  const gap = Math.hypot(
    positionPoint.x - centerPoint.x,
    positionPoint.y - centerPoint.y,
  );

  const show = gap >= (shown ? HIDE_GAP_PX : SHOW_GAP_PX);

  // Adjusting state while rendering, the sanctioned way to derive a value from
  // a previous one: React re-runs this render straight away, and the second run
  // settles because the outcome only depends on `gap`, which has not moved.
  if (show !== shown) {
    setShown(show);
  }

  const ux = gap > 0 ? (positionPoint.x - centerPoint.x) / gap : 0;

  const uy = gap > 0 ? (positionPoint.y - centerPoint.y) / gap : 0;

  // Anything longer has already left the screen, and the dots are drawn one per
  // 13 px: a position a few hundred kilometres off at close zoom would ask the
  // renderer for hundreds of thousands of them.
  const length = Math.max(0, Math.min(gap - CLEARANCE_PX, size.x + size.y));

  const x1 = Math.round(centerPoint.x + ux * CROSSHAIR_CLEARANCE_PX);

  const y1 = Math.round(centerPoint.y + uy * CROSSHAIR_CLEARANCE_PX);

  const x2 = Math.round(x1 + ux * length);

  const y2 = Math.round(y1 + uy * length);

  const positionCoord = [position.lon, position.lat];

  const centerCoord = [center.lon, center.lat];

  return createPortal(
    <div
      className={classes.hud}
      style={{ visibility: show ? 'visible' : 'hidden' }}
    >
      {show && !hideLine && (
        <svg className={classes.line} style={{ opacity }}>
          <line className={classes.halo} x1={x1} y1={y1} x2={x2} y2={y2} />

          <line className={classes.stroke} x1={x1} y1={y1} x2={x2} y2={y2} />
        </svg>
      )}

      <svg
        className={classes.crosshair}
        width={CROSSHAIR_SIZE}
        height={CROSSHAIR_SIZE}
        viewBox="-20 -20 40 40"
      >
        <g
          opacity=".67"
          fill="none"
          stroke="#fff"
          strokeWidth="4.5"
          strokeLinecap="round"
        >
          <path d="M-8 .5h-8.5v0h-.5M9 .5h9M.5-8v-9M.5 9v9" />

          <circle cx=".5" cy=".5" r="13" strokeLinejoin="round" />
        </g>

        <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round">
          <path d="M-8 .5h-8.5v0h-.5M9 .5h9M.5-8v-9M.5 9v9" />

          <circle cx=".5" cy=".5" r="13" strokeLinejoin="round" />
        </g>
      </svg>

      {show && !hideLine && (
        <div className={classes.readout} style={{ opacity }}>
          {formatDistance(
            distance(positionCoord, centerCoord, { units: 'meters' }),
            language,
          )}{' '}
          · {Math.round(bearing(positionCoord, centerCoord) + 360) % 360}°
        </div>
      )}
    </div>,
    container,
  );
}
