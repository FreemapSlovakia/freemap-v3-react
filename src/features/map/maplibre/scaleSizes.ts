import { mapOutputs } from './styleOutputs.js';

// Sizes in pixels, or factors of one. Not those in ems or line widths
// (`text-offset`, `line-dasharray`), which follow, as `icon-offset` does
// `icon-size`.
const SIZE_PROPS = {
  layout: [
    'icon-padding',
    'icon-size',
    'icon-text-fit-padding',
    'symbol-spacing',
    'text-padding',
    'text-size',
  ],
  paint: [
    'circle-radius',
    'circle-stroke-width',
    'heatmap-radius',
    'icon-halo-blur',
    'icon-halo-width',
    'icon-translate',
    'line-blur',
    'line-gap-width',
    'line-offset',
    'line-width',
    'text-halo-blur',
    'text-halo-width',
    'text-translate',
  ],
} as const;

/** The least MapLibre takes, where it isn't 0. */
const MINIMA: Record<string, number> = {
  'heatmap-radius': 1,
  'symbol-spacing': 1,
};

/** Several numbers, which no expression multiplies. */
const LISTS = new Set([
  'icon-padding',
  'icon-text-fit-padding',
  'icon-translate',
  'text-translate',
]);

/** What MapLibre draws with where a style leaves the size out. */
const DEFAULTS: Record<
  string,
  { layout?: Record<string, number>; paint?: Record<string, number> }
> = {
  circle: { paint: { 'circle-radius': 5 } },
  heatmap: { paint: { 'heatmap-radius': 30 } },
  line: { paint: { 'line-width': 1 } },
  symbol: { layout: { 'icon-size': 1, 'text-size': 16 } },
};

/**
 * A size (a number, numbers, a legacy function or an expression) of `prop`
 * times `scale`; a list known only as it is drawn is left as is.
 */
function scaleSize(value: unknown, prop: string, scale: number): unknown {
  const walk = (item: unknown) => scaleSize(item, prop, scale);

  const min = MINIMA[prop];

  if (typeof value === 'number') {
    return min === undefined ? value * scale : Math.max(min, value * scale);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] !== 'string') {
    return value.map(walk);
  }

  const mapped = mapOutputs(value, walk);

  if (mapped !== undefined || LISTS.has(prop)) {
    return mapped ?? value;
  }

  const scaled = ['*', scale, value];

  return min === undefined ? scaled : ['max', min, scaled];
}

/** Enlarges a style layer's labels, icons and lines, as `featureScale` asks. */
export function scaleSizes(
  layer: {
    type: string;
    layout?: Record<string, unknown>;
    paint?: Record<string, unknown>;
  },
  scale: number,
): void {
  for (const group of ['layout', 'paint'] as const) {
    const props: Record<string, unknown> = {
      ...DEFAULTS[layer.type]?.[group],
      ...layer[group],
    };

    for (const prop of SIZE_PROPS[group]) {
      if (props[prop] !== undefined) {
        props[prop] = scaleSize(props[prop], prop, scale);
      }
    }

    layer[group] = props;
  }
}
