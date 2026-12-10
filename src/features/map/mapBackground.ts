/** What shows wherever no layer draws: no base map, or a transparent one. */
export function mapBackgroundStyle(
  color: string,
  checkerboard: boolean,
): {
  backgroundColor: string;
  backgroundImage: string;
  backgroundSize: string;
} {
  return {
    backgroundColor: color,
    // The second square is pulled towards grey, so it shows on any colour.
    backgroundImage: checkerboard
      ? `repeating-conic-gradient(${color} 0 25%, color-mix(in srgb, ${color} 80%, #808080) 0 50%)`
      : '',
    backgroundSize: checkerboard ? '16px 16px' : '',
  };
}
