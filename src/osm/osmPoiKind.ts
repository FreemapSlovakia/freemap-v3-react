import {
  getGenericNameFromOsmElementSync,
  resolveGenericName,
  resolveGenericNameParts,
} from './osmNameResolver.js';
import { osmTagToIconMapping } from './osmTagToIconMapping.js';
import type { OsmMapping } from './types.js';

/**
 * An OSM element's POI icon and what kind of thing it is, as its marker and
 * tooltip show them; no kind until the mapping has loaded.
 */
export function osmPoiKind(
  tags: Record<string, string>,
  elementType: 'node' | 'way' | 'relation' | undefined,
  mapping: OsmMapping | undefined,
): { poi: string | undefined; generic: string } {
  return {
    poi: resolveGenericName(osmTagToIconMapping, tags)[0],
    generic:
      mapping && elementType
        ? getGenericNameFromOsmElementSync(
            tags,
            elementType,
            mapping.osmTagToNameMapping,
            mapping.colorNames,
          )
        : '',
  };
}

/**
 * How specific the element's kind is: the tags its names are made of, so a
 * drinking water spring (`natural`, `drinking_water`) outranks a plain spring.
 */
export function osmKindSpecificity(
  tags: Record<string, string>,
  mapping: OsmMapping,
): number {
  return resolveGenericNameParts(mapping.osmTagToNameMapping, tags).reduce(
    (sum, part) => sum + Object.keys(part.tags).length,
    0,
  );
}
