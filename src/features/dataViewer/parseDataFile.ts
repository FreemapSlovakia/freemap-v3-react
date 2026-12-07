import { KML_IMPORT_KEYS, withoutKeys } from '@shared/featureProperties.js';
import * as toGeoJSON from '@tmcw/togeojson';
import { flatten } from '@turf/flatten';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { withGpxHoles } from './gpxHoles.js';
import { extractKmlFromKmz } from './kmz.js';
import { parseGeojsonFile } from './parseGeojsonFile.js';
import { parseGpx } from './parseGpx.js';
import { FM_KIND, type FmKind, isFmKind } from './provenance.js';
import { withCanonicalTimes } from './trackChannels.js';

type SourceFormat = 'gpx' | 'tcx' | 'kml' | 'geojson' | 'shapefile';

// Deterministically classifies a parsed feature by its source. GPX carries
// togeojson's `_gpxType` (`trk`/`rte`); TCX is always a recording; KML/GeoJSON
// geometry is generic. Points are waypoints regardless of format.
function kindForFeature(feature: Feature, format: SourceFormat): FmKind {
  // Respect a kind already stamped by us (e.g. re-importing a GeoJSON we
  // exported) so provenance round-trips instead of collapsing to 'feature'.
  const existing = feature.properties?.[FM_KIND];

  if (isFmKind(existing)) {
    return existing;
  }

  const type = feature.geometry.type;

  if (type === 'Point' || type === 'MultiPoint') {
    return 'waypoint';
  }

  if (format === 'gpx') {
    const gpxType = feature.properties?.['_gpxType'];

    return gpxType === 'trk'
      ? 'track'
      : gpxType === 'rte'
        ? 'route'
        : 'feature';
  }

  if (format === 'tcx') {
    return type === 'LineString' || type === 'MultiLineString'
      ? 'track'
      : 'feature';
  }

  return 'feature';
}

function stampKind<G extends Geometry>(
  feature: Feature<G>,
  format: SourceFormat,
): Feature<G> {
  return {
    ...feature,
    properties: {
      ...feature.properties,
      [FM_KIND]: kindForFeature(feature, format),
    },
  };
}

// togeojson's `tcx` exposes the extended channels as top-level properties under
// names the colorizers don't read; relocate them onto `coordinateProperties` so
// cadence/speed/power/HR colorize the same as an imported GPX.
const TCX_REMAP: Record<string, string> = {
  cadences: 'cads',
  speeds: 'speeds',
  watts: 'powers',
  heartRates: 'heart',
};

function normalizeTcxFeature(
  feature: Feature<Geometry | null>,
): Feature<Geometry | null> {
  const props = feature.properties;

  if (!props) {
    return feature;
  }

  const cp: Record<string, unknown> = {
    ...(props['coordinateProperties'] as Record<string, unknown> | undefined),
  };

  const next: Record<string, unknown> = { ...props };

  let changed = false;

  for (const [from, to] of Object.entries(TCX_REMAP)) {
    if (from in next) {
      // Keep the core HeartRateBpm series already on coordinateProperties.heart
      // in preference to the `heartRates` activity extension.
      if (!(to in cp)) {
        cp[to] = next[from];
      }

      delete next[from];

      changed = true;
    }
  }

  if (!changed) {
    return feature;
  }

  next['coordinateProperties'] = cp;

  return { ...feature, properties: next };
}

function normalizeTcx(
  fc: FeatureCollection<Geometry | null>,
): FeatureCollection<Geometry | null> {
  return { ...fc, features: fc.features.map(normalizeTcxFeature) };
}

function parseXml(text: string): Document | null {
  const doc = new DOMParser().parseFromString(text, 'text/xml');

  return doc.getElementsByTagName('parsererror').length > 0 ? null : doc;
}

// The track-viewer / convert-to-drawing pipeline keys a feature's label on
// `name`. Foreign GeoJSON carries it under `title` (Mapbox simplestyle) or
// `label`; normalize to `name` so labels survive for every format alike.
// Features converted in from another tool arrive written the same way, so they
// go through this too.
export function normalizeName<G extends Geometry | null>(
  feature: Feature<G>,
): Feature<G> {
  const props = feature.properties;

  if (!props) {
    return feature;
  }

  // Ours under a template, which renders the label: `name` is then the label as
  // rendered (`title`), never a GeoJSON property — the table carries those.
  if (props['freemap:label'] != null) {
    const { name: _name, title, ...rest } = props;

    return {
      ...feature,
      properties: typeof title === 'string' ? { ...rest, name: title } : rest,
    };
  }

  if (props['name'] != null) {
    return feature;
  }

  const label =
    typeof props['title'] === 'string'
      ? props['title']
      : typeof props['label'] === 'string'
        ? props['label']
        : undefined;

  return label === undefined
    ? feature
    : { ...feature, properties: { ...props, name: label } };
}

/** A KML import without the keys that mean nothing once imported. */
function withoutKmlKeys<G extends Geometry | null>(
  fc: FeatureCollection<G>,
): FeatureCollection<G> {
  return {
    ...fc,
    features: fc.features.map((f) =>
      KML_IMPORT_KEYS.some((key) => f.properties?.[key] !== undefined)
        ? { ...f, properties: withoutKeys(f.properties, KML_IMPORT_KEYS) }
        : f,
    ),
  };
}

/**
 * A collection of one kind of geometry as the multi-geometry it is: a KML
 * `<MultiGeometry>` comes from togeojson as a collection, which nothing can
 * edit, convert or export as one shape. A mixed collection stays as it is.
 */
function withMultiGeometry<G extends Geometry>(
  feature: Feature<G>,
): Feature<Geometry> {
  if (feature.geometry.type !== 'GeometryCollection') {
    return feature;
  }

  // Points, lines and polygons, nested collections and multi-parts opened.
  const parts = flatten(feature).features.map((part) => part.geometry);

  const [first] = parts;

  if (!first || parts.some((part) => part.type !== first.type)) {
    return feature;
  }

  return {
    ...feature,
    geometry:
      parts.length === 1
        ? first
        : ({
            type: `Multi${first.type}`,
            coordinates: parts.map((part) => part.coordinates),
          } as Geometry),
  };
}

// The single finalizer every format funnels through: drop null-geometry
// features (togeojson can emit them), normalize labels and the times spelling,
// and stamp each feature's source provenance (`fm:kind`). Returns null when
// nothing usable remains (treated as a parse error).
function toGeojson(
  fc: FeatureCollection<Geometry | null>,
  format: SourceFormat,
): FeatureCollection | null {
  const features = fc.features
    .filter((f): f is Feature<Geometry> => f.geometry != null)
    .map(withMultiGeometry)
    .map(normalizeName)
    .map(withCanonicalTimes)
    .map((f) => stampKind(f, format));

  return features.length > 0 ? { type: 'FeatureCollection', features } : null;
}

// Resolves a track file's format from its name, falling back to its XML root
// element, and converts it to a FeatureCollection for the store — GPX via
// togeojson plus our `freemap:*` / `osmand:*` enrichment, KML/TCX/GeoJSON
// likewise. Unknown XML is tried as GPX; non-XML (and empty results) yield null.
export function parseDataFile(
  text: string,
  filename: string,
): FeatureCollection | null {
  const name = filename.toLowerCase();

  if (name.endsWith('.geojson') || name.endsWith('.json')) {
    const fc = parseGeojsonFile(text);

    return fc ? toGeojson(fc, 'geojson') : null;
  }

  const doc = parseXml(text);

  if (!doc) {
    // Not XML — fall back to GeoJSON detection by content, so a JSON body
    // imports even without a .geojson/.json extension (e.g. a URL with a
    // query string, or a mislabeled file).
    const fc = parseGeojsonFile(text);

    return fc ? toGeojson(fc, 'geojson') : null;
  }

  // A recognized root element is authoritative (so a mislabeled extension still
  // imports); the file extension only disambiguates unrecognized XML, and
  // `.kmz` was unzipped to KML upstream. Anything else is treated as GPX.
  const root = doc.documentElement.localName;

  const format =
    root === 'kml'
      ? 'kml'
      : root === 'TrainingCenterDatabase'
        ? 'tcx'
        : root === 'gpx'
          ? 'gpx'
          : name.endsWith('.kml') || name.endsWith('.kmz')
            ? 'kml'
            : name.endsWith('.tcx')
              ? 'tcx'
              : 'gpx';

  if (format === 'kml') {
    return toGeojson(withoutKmlKeys(toGeoJSON.kml(doc)), 'kml');
  }

  if (format === 'tcx') {
    return toGeojson(normalizeTcx(toGeoJSON.tcx(doc)), 'tcx');
  }

  return toGeojson(withGpxHoles(parseGpx(doc)), 'gpx');
}

// A ZIP archive (and therefore a KMZ) opens with the local-file-header magic
// bytes `PK\x03\x04`.
function isZip(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

/** A file's features, or a zipped shapefile layer's, by its name. */
export type DataPart = { name: string; features: Feature[] };

const DATA_EXTENSION = /\.(gpx|kml|kmz|tcx|geojson|json|zip)$/i;

// Parses raw track bytes of any supported format, detecting a ZIP by content
// rather than by name: one holding a .shp is read as zipped shapefiles, any
// other as a KMZ. Everything else is decoded as UTF-8 text for `parseDataFile`.
// Returns its parts — one per shapefile layer, else the file — or null when
// nothing usable parses.
export async function parseDataParts(
  buffer: ArrayBuffer,
  filename: string,
): Promise<DataPart[] | null> {
  const bytes = new Uint8Array(buffer);

  if (isZip(bytes)) {
    const { shapefilesFromZip } = await import('./shapefile.js');

    const layers = await shapefilesFromZip(buffer);

    if (layers) {
      const parts = layers.flatMap(({ name, features }) => {
        const fc = toGeojson(
          { type: 'FeatureCollection', features },
          'shapefile',
        );

        return fc ? [{ name, features: fc.features }] : [];
      });

      return parts.length ? parts : null;
    }
  }

  const fc = isZip(bytes)
    ? await extractKmlFromKmz(buffer).then((kml) =>
        kml == null ? null : parseDataFile(kml, filename),
      )
    : parseDataFile(new TextDecoder('utf-8').decode(bytes), filename);

  return (
    fc && [
      { name: filename.replace(DATA_EXTENSION, ''), features: fc.features },
    ]
  );
}

/** All of {@link parseDataParts} as one collection. */
export async function parseDataBuffer(
  buffer: ArrayBuffer,
  filename: string,
): Promise<FeatureCollection | null> {
  const parts = await parseDataParts(buffer, filename);

  return (
    parts && {
      type: 'FeatureCollection',
      features: parts.flatMap((part) => part.features),
    }
  );
}
