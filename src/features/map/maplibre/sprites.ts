import { mapOutputs } from './styleOutputs.js';

/** The sprite whose images go by plain name; others' by `<sprite>:<name>`. */
export const DEFAULT_SPRITE = 'default';

const IMAGE_PROPS = {
  layout: ['icon-image'],
  paint: [
    'background-pattern',
    'fill-extrusion-pattern',
    'fill-pattern',
    'line-pattern',
  ],
} as const;

/**
 * An image name (a string, a legacy function or an expression) of a style whose
 * sprites `ids` load as `<prefix>/<id>`.
 */
function prefixImage(value: unknown, prefix: string, ids: string[]): unknown {
  const walk = (item: unknown) => prefixImage(item, prefix, ids);

  const namesSprite = (name: unknown) =>
    ids.some((id) => String(name).startsWith(`${id}:`));

  if (typeof value === 'string') {
    // An empty name is no image.
    return (
      value &&
      `${prefix}/${namesSprite(value) ? value : `${DEFAULT_SPRITE}:${value}`}`
    );
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    switch (value[0]) {
      case 'image':
        return ['image', walk(value[1])];
      case 'coalesce':
        // Of images, the first one there is counts, not the first one set.
        if (JSON.stringify(value).includes('["image",')) {
          return value.map((item, i) => {
            const image = i > 0 ? walk(item) : item;

            // As an image, or a missing name, prefixed, would count as set.
            return Array.isArray(image) && image[0] === 'concat'
              ? ['image', image]
              : image;
          });
        }

        break;
      case 'concat':
        if (namesSprite(value[1])) {
          return ['concat', `${prefix}/`, ...value.slice(1)];
        }
    }
  }

  // A name known only as it is drawn is told by whether the style has plain
  // ones.
  return (
    mapOutputs(value, walk) ?? [
      'concat',
      ids.includes(DEFAULT_SPRITE)
        ? `${prefix}/${DEFAULT_SPRITE}:`
        : `${prefix}/`,
      value,
    ]
  );
}

/** The images among a `text-field`'s sections. */
function prefixTextImages(
  value: unknown,
  prefix: string,
  ids: string[],
): unknown {
  return !Array.isArray(value)
    ? value
    : value[0] === 'image'
      ? prefixImage(value, prefix, ids)
      : value.map((item) => prefixTextImages(item, prefix, ids));
}

/** Points a style layer's icons and patterns at its own map's sprites. */
export function prefixImages(
  layer: {
    layout?: Record<string, unknown>;
    paint?: Record<string, unknown>;
  },
  prefix: string,
  ids: string[],
): void {
  for (const group of ['layout', 'paint'] as const) {
    const props = layer[group];

    for (const prop of IMAGE_PROPS[group]) {
      if (props?.[prop] !== undefined) {
        props[prop] = prefixImage(props[prop], prefix, ids);
      }
    }
  }

  if (layer.layout?.['text-field'] !== undefined) {
    layer.layout['text-field'] = prefixTextImages(
      layer.layout['text-field'],
      prefix,
      ids,
    );
  }
}
