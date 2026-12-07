import type { Feature, FeatureCollection } from 'geojson';
import { type DataPart, parseDataParts } from './parseDataFile.js';

export type ParsedDataFiles = {
  /** Every file, or zipped shapefile layer, that parsed, in order. */
  parts: DataPart[];
  /** All parsed features merged into one collection, or null if none parsed. */
  merged: FeatureCollection | null;
  /** Names of files that could not be read or parsed. */
  failed: string[];
};

/**
 * The parts as one collection; with `key`, each feature names its part there,
 * unless it holds a value of its own under that key.
 */
export function mergeParts(
  parts: readonly DataPart[],
  key?: string,
): FeatureCollection | null {
  const features: Feature[] = parts.flatMap(({ name, features }) =>
    key
      ? features.map((feature) =>
          feature.properties && Object.hasOwn(feature.properties, key)
            ? feature
            : {
                ...feature,
                properties: { ...feature.properties, [key]: name },
              },
        )
      : features,
  );

  return features.length ? { type: 'FeatureCollection', features } : null;
}

// Reads and parses several track files of any supported format (GPX/KML/KMZ/
// TCX/GeoJSON, zipped shapefiles), merging every feature into a single
// collection in file order. Files that don't parse are skipped and reported by
// name in `failed`.
export async function parseDataFiles(files: File[]): Promise<ParsedDataFiles> {
  const parts: DataPart[] = [];

  const failed: string[] = [];

  for (const file of files) {
    let fileParts: DataPart[] | null = null;

    try {
      fileParts = await parseDataParts(await file.arrayBuffer(), file.name);
    } catch {
      fileParts = null;
    }

    if (fileParts) {
      parts.push(...fileParts);
    } else {
      failed.push(file.name);
    }
  }

  return { parts, merged: mergeParts(parts), failed };
}
