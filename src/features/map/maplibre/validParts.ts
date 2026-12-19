import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import type { StyleSpecification } from 'maplibre-gl';

/**
 * The style without the layers and sources that break the style spec, as
 * MapLibre refuses the whole merged style for one of them, every other map's
 * changes with it.
 */
export function validParts(style: StyleSpecification): StyleSpecification {
  let valid = style;

  // Again after a removal: a layer of a removed source is invalid only then.
  for (;;) {
    const errors = validateStyleMin(valid).filter(
      (error) => error.severity !== 'warning',
    );

    const at = (path: string) =>
      errors.some(
        ({ message }) =>
          message.startsWith(path) && /^[.:[]/.test(message.slice(path.length)),
      );

    const layers = valid.layers.filter((_, i) => !at(`layers[${i}]`));

    const sources = Object.entries(valid.sources).filter(
      ([id]) => !at(`sources.${id}`),
    );

    if (
      layers.length === valid.layers.length &&
      sources.length === Object.keys(valid.sources).length
    ) {
      return valid;
    }

    console.warn('Invalid parts of a map style left out:', errors);

    valid = { ...valid, layers, sources: Object.fromEntries(sources) };
  }
}
