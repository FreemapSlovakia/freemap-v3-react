import { coordEach } from '@turf/meta';
import type { Feature, FeatureCollection, Geometry } from 'geojson';

// Krovak East North (proj4's krovak without `+czech`) with Slovakia's 1 m shift
// to WGS 84 (EPSG:5514 + EPSG:15965 "S-JTSK to WGS 84 (4)"), over whatever
// shift a .prj gives: proj4's own, and the older 3-parameter one, land metres off.
const S_JTSK =
  '+proj=krovak +lat_0=49.5 +lon_0=24.8333333333333 +alpha=30.2881397527778 +k=0.9999 +x_0=0 +y_0=0 +ellps=bessel +towgs84=485,169.5,483.8,7.786,4.398,4.103,0 +units=m +no_defs';

/**
 * What an S-JTSK Krovak .prj is read as (Ferro or Greenwich, the same grid):
 * East North (negative), or classic, whose file holds southing then westing.
 */
function sJtskAxes(prj: string): 'east-north' | 'classic' | undefined {
  if (!/krovak/i.test(prj) || !/JTSK/i.test(prj) || /JTSK03/i.test(prj)) {
    return undefined;
  }

  // ESRI says East_North or X_Scale -1; OGC WKT names it with a space, or by
  // an east axis.
  return /East[ _]?North|"X_Scale",\s*-1|AXIS\[[^\]]*\bEAST\b/i.test(prj)
    ? 'east-north'
    : 'classic';
}

/** Classic S-JTSK positions into WGS 84, in place: fresh from the parser. */
function fromClassicSJtsk(
  geometries: (Geometry | null)[],
  proj4: typeof import('proj4'),
) {
  const converter = proj4(S_JTSK, 'WGS84');

  for (const geometry of geometries) {
    if (geometry) {
      coordEach(geometry, (p) => {
        const [lon, lat] = converter.forward([-p[1]!, -p[0]!]);

        p[0] = lon!;
        p[1] = lat!;
      });
    }
  }

  return geometries;
}

/** Projected coordinates that no .prj (or one proj4 can't read) turned into degrees. */
function inDegrees(fc: FeatureCollection<Geometry | null>): boolean {
  let degrees = true;

  coordEach(fc as FeatureCollection, ([lon, lat]) => {
    degrees &&= Math.abs(lon!) <= 180 && Math.abs(lat!) <= 90;
  });

  return degrees;
}

/** A shapefile's features, by its name. */
export type ShapefileLayer = {
  name: string;
  features: Feature<Geometry | null>[];
};

/**
 * Every layer of a zipped shapefile, in WGS 84 by its .prj, text decoded by its
 * .cpg. Null when the archive holds no .shp, so it can be tried as a KMZ.
 */
export async function shapefilesFromZip(
  buffer: ArrayBuffer,
): Promise<ShapefileLayer[] | null> {
  const { unzipSync } = await import('fflate');

  let entries: Record<string, Uint8Array>;

  try {
    entries = unzipSync(new Uint8Array(buffer), {
      filter: ({ name }) =>
        !name.startsWith('__MACOSX/') && /\.(shp|dbf|prj|cpg)$/i.test(name),
    });
  } catch {
    return null;
  }

  // Sidecars by the layer's path, case ignored: archives made on Windows mix it.
  const files = new Map<
    string,
    Partial<Record<'shp' | 'dbf' | 'prj' | 'cpg', Uint8Array>> & {
      name?: string;
    }
  >();

  for (const [path, bytes] of Object.entries(entries)) {
    const dot = path.lastIndexOf('.');

    const ext = path.slice(dot + 1).toLowerCase();

    const layer = path.slice(0, dot).toLowerCase();

    files.set(layer, {
      ...files.get(layer),
      [ext]: bytes,
      // As the .shp is named, folders dropped.
      ...(ext === 'shp' && {
        // Either separator: some Windows tools zip `\` paths.
        name: path.slice(
          Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1,
          dot,
        ),
      }),
    });
  }

  const layers = [...files.values()].flatMap(({ shp, name, ...rest }) =>
    shp ? [{ shp, name: name ?? '', ...rest }] : [],
  );

  if (!layers.length) {
    return null;
  }

  // Only now, so a KMZ never loads them.
  const [{ combine, parseDbf, parseShp }, { default: proj4 }] =
    await Promise.all([import('shpjs'), import('proj4')]);

  const decoder = new TextDecoder();

  return layers.map(({ name, shp, dbf, prj, cpg }) => {
    const prjText = prj && decoder.decode(prj);

    const axes = prjText ? sJtskAxes(prjText) : undefined;

    const geometries =
      axes === 'classic'
        ? fromClassicSJtsk(parseShp(shp), proj4)
        : parseShp(shp, axes === 'east-north' ? S_JTSK : prjText);

    const fc = combine([geometries, dbf && parseDbf(dbf, cpg)]);

    if (!inDegrees(fc)) {
      throw new Error('unknown shapefile projection');
    }

    // Without shpjs's bbox: the record's extent, in projected metres or loosely
    // reprojected, which GeoJSON validation rejects as not the geometry's own.
    return {
      name,
      features: fc.features.map((feature) => {
        if (!feature.geometry || !('bbox' in feature.geometry)) {
          return feature;
        }

        const { bbox: _bbox, ...geometry } = feature.geometry;

        return { ...feature, geometry: geometry as Geometry };
      }),
    };
  });
}
