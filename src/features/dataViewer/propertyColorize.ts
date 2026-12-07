import { featureDataProps } from '@shared/featureProperties.js';
import {
  fieldSafe,
  parsePairs,
  serializePairs,
} from '@shared/urlSerialization.js';
import Color from 'color';
import type { Feature } from 'geojson';
import z from 'zod';

export const PropertyColorizeSchema = z.object({
  key: z.string(),
  /** Each value's color, kept once given; one missing takes a free palette color. */
  colors: z.record(z.string(), z.string()),
});

export type PropertyColorize = z.infer<typeof PropertyColorizeSchema>;

// Tableau 10: told apart at a glance, and none of them pale on a light map.
const PALETTE = [
  '#4e79a7',
  '#f28e2b',
  '#e15759',
  '#76b7b2',
  '#59a14f',
  '#edc948',
  '#b07aa1',
  '#ff9da7',
  '#9c755f',
  '#bab0ac',
];

/** The palette's colors, then hues a golden angle apart, so none repeats. */
export function paletteColor(index: number): string {
  if (index < PALETTE.length) {
    return PALETTE[index]!;
  }

  const hue = ((index - PALETTE.length) * 137.508 + 15) % 360;

  return Color.hsl(hue, 65, 45).hex().toLowerCase();
}

const collator = new Intl.Collator(undefined, { numeric: true });

/** The value a feature is grouped under; undefined where it has none. */
export function categoryOf(feature: Feature, key: string): string | undefined {
  const props = featureDataProps(feature.properties);

  // Own keys only: a link may name `constructor`.
  return (Object.hasOwn(props, key) && props[key]) || undefined;
}

/** The values the features take, in natural order (A2 before A10). */
export function categoriesOf(features: readonly Feature[], key: string) {
  const values = new Set<string>();

  for (const feature of features) {
    const value = categoryOf(feature, key);

    if (value !== undefined) {
      values.add(value);
    }
  }

  return [...values].sort(collator.compare);
}

/** Each property some feature has a value for, with its values, in one pass. */
function valuesByKey(features: readonly Feature[]): Map<string, Set<string>> {
  const values = new Map<string, Set<string>>();

  for (const feature of features) {
    for (const [key, value] of Object.entries(
      featureDataProps(feature.properties),
    )) {
      if (value) {
        values.set(key, (values.get(key) ?? new Set()).add(value));
      }
    }
  }

  return values;
}

/** Every property some feature has a value for, in natural order. */
export function categoryKeys(features: readonly Feature[]): string[] {
  return [...valuesByKey(features).keys()].sort(collator.compare);
}

/**
 * The key coloring is offered by first: `preferred` — the property an import
 * named each file in — where it tells features apart, else the fewest groups
 * but more than one.
 */
export function defaultCategoryKey(
  features: readonly Feature[],
  preferred?: string,
): string | undefined {
  const values = valuesByKey(features);

  if (preferred !== undefined && (values.get(preferred)?.size ?? 0) > 1) {
    return preferred;
  }

  let best: { key: string; count: number } | undefined;

  for (const [key, { size: count }] of [...values].sort(([a], [b]) =>
    collator.compare(a, b),
  )) {
    if (!best || (count > 1 && (best.count < 2 || count < best.count))) {
      best = { key, count };
    }
  }

  return best?.key;
}

/** Past this, the link names the key alone: every history step carries it. */
const URL_COLORS_BUDGET = 2000;

/**
 * The `track-colorize-prop` param: the key, then the kept colors as a pair
 * field `C`. A value the link can't carry takes a free palette color there.
 */
export function serializePropertyColorize({
  key,
  colors,
}: PropertyColorize): string | undefined {
  if (!fieldSafe(key)) {
    return undefined;
  }

  const text =
    key +
    serializePairs(
      'C',
      Object.fromEntries(
        Object.entries(colors).filter(
          ([value, color]) => fieldSafe(value) && fieldSafe(color),
        ),
      ),
    );

  return text.length > URL_COLORS_BUDGET ? key : text;
}

export function parsePropertyColorize(
  text: string,
): PropertyColorize | undefined {
  const [key, field] = text.split('\x1e');

  return key
    ? {
        key,
        colors: Object.fromEntries(
          field?.startsWith('C') ? parsePairs(field) : [],
        ),
      }
    : undefined;
}

/** Each value's color: the one it keeps, else the first palette color free. */
export function categoryColors(
  features: readonly Feature[],
  { key, colors }: PropertyColorize,
): Map<string, string> {
  const taken = new Set(Object.values(colors));

  let next = 0;

  const free = () => {
    while (taken.has(paletteColor(next))) {
      next++;
    }

    return paletteColor(next++);
  };

  return new Map(
    categoriesOf(features, key).map((value) => [
      value,
      Object.hasOwn(colors, value) ? colors[value]! : free(),
    ]),
  );
}

/** Each feature's color by its value, by index; undefined where it has none. */
export function featureCategoryColors(
  features: readonly Feature[],
  colorize: PropertyColorize,
): (string | undefined)[] {
  const colors = categoryColors(features, colorize);

  return features.map((feature) => {
    const value = categoryOf(feature, colorize.key);

    return value === undefined ? undefined : colors.get(value);
  });
}

/**
 * A coloring by `key` that keeps every value's color, so deleting, adding or
 * renaming a value recolors no other.
 */
export function frozenColorize(
  features: readonly Feature[],
  key: string,
  colors: Record<string, string> = {},
): PropertyColorize {
  return {
    key,
    colors: Object.fromEntries(categoryColors(features, { key, colors })),
  };
}
