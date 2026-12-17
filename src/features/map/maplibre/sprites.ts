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
 * A legacy function giving image names: `{ stops: [[at, name], …], default }`
 * or `{ type: 'identity', property }`.
 */
function prefixFunction(
  value: unknown,
  walk: (item: unknown) => unknown,
): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if ('type' in value && value.type === 'identity' && 'property' in value) {
    return walk(['get', value.property]);
  }

  return {
    ...value,
    ...('default' in value && { default: walk(value.default) }),
    ...('stops' in value &&
      Array.isArray(value.stops) && {
        stops: value.stops.map(([at, name]: [unknown, unknown]) => [
          at,
          walk(name),
        ]),
      }),
  };
}

/**
 * An image name (a string, a legacy function or an expression) of a style whose
 * sprites `ids` load as `<prefix>/<id>`. Names are prefixed where a `step`,
 * `match` or `case` gives them, as a zoom `step` must stay outermost.
 */
function prefixImage(value: unknown, prefix: string, ids: string[]): unknown {
  const walk = (item: unknown) => prefixImage(item, prefix, ids);

  if (typeof value === 'string') {
    const named = ids.some((id) => value.startsWith(`${id}:`));

    // An empty name is no image.
    return value && `${prefix}/${named ? value : `${DEFAULT_SPRITE}:${value}`}`;
  }

  if (!Array.isArray(value)) {
    return prefixFunction(value, walk);
  }

  const last = value.length - 1;

  switch (value[0]) {
    case 'literal':
    case 'image':
      return [value[0], walk(value[1])];
    case 'let':
      return value.with(last, walk(value[last]));
    case 'step':
    case 'case':
      return value.map((item, i) =>
        i > 0 && (i % 2 === 0 || (value[0] === 'case' && i === last))
          ? walk(item)
          : item,
      );
    case 'match':
      return value.map((item, i) =>
        i === last || (i > 2 && i % 2 === 1) ? walk(item) : item,
      );
    case 'coalesce':
      // Of names, the first one set counts; of images, the first one there is.
      if (JSON.stringify(value).includes('["image",')) {
        return value.map((item, i) => (i > 0 ? walk(item) : item));
      }

      break;
    case 'concat':
      // Names its sprite itself.
      if (ids.some((id) => String(value[1]).startsWith(`${id}:`))) {
        return ['concat', `${prefix}/`, ...value.slice(1)];
      }
  }

  // Known only as it is drawn, so told by whether the style has plain names.
  return [
    'concat',
    ids.includes(DEFAULT_SPRITE)
      ? `${prefix}/${DEFAULT_SPRITE}:`
      : `${prefix}/`,
    value,
  ];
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
