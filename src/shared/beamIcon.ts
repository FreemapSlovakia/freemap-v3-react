export interface BeamOptions {
  /** Half the angle the wedge spans, degrees; anything up to a full circle. */
  halfAngle: number;
  /** The square that must hold the wedge whichever way it is turned. */
  size: number;
  radius: number;
  color: string;
  /** Where the fade starts, as a fraction of the radius. */
  innerStop: number;
  innerOpacity: number;
  /** Two beams on one page must not share a gradient id. */
  gradientId: string;
}

/**
 * A wedge fading outwards from its apex at the square's middle, pointing
 * north. Used both for where a device is facing and for the slice of horizon a
 * panorama holds — same geometry, different size and colour.
 */
/** `beamSvg`'s path attributes for a wedge dragged to aim. */
export const BEAM_GRAB_ATTRIBUTES = ' style="pointer-events:all;cursor:grab"';

export function beamSvg(
  {
    halfAngle,
    size,
    radius,
    color,
    innerStop,
    innerOpacity,
    gradientId,
  }: BeamOptions,
  pathAttributes = '',
): string {
  const half = (Math.min(halfAngle, 179.95) * Math.PI) / 180;

  const wedge = (r: number) =>
    `M0 0L${(r * Math.sin(-half)).toFixed(2)} ${(-r * Math.cos(-half)).toFixed(2)}A${r} ${r} 0 ${halfAngle > 90 ? 1 : 0} 1 ${(r * Math.sin(half)).toFixed(2)} ${(-r * Math.cos(half)).toFixed(2)}Z`;

  // `display:block` is load-bearing: inline the svg would sit on the text
  // baseline, leaving its wrapper taller, so rotating about the middle would
  // swing the apex.
  //
  // The arc's flags are large-arc then sweep, in that order — past half the
  // circle the short way round is the wrong one, and the two swapped draw a
  // spindle through the apex.
  return `<svg style="display:block" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-size / 2} ${-size / 2} ${size} ${size}">
    <radialGradient id="${gradientId}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${radius}">
      <stop offset="${innerStop}" stop-color="${color}" stop-opacity="${innerOpacity}"/>
      <stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </radialGradient>
    <path${pathAttributes} fill="url(#${gradientId})" d="${wedge(radius)}"/>
  </svg>`;
}
