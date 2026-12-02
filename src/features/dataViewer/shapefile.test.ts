import { readFileSync } from 'node:fs';
import { strToU8, unzipSync, zipSync } from 'fflate';
import type { MultiPolygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { parseDataBuffer } from './parseDataFile.js';

const arrayBuffer = (bytes: Uint8Array) =>
  bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;

// Written by `ogr2ogr -t_srs EPSG:5514` (East North) and `EPSG:5513` (classic,
// southing then westing) — ESRI .prj, UTF-8 .cpg — from the WGS 84 corners below;
// the `ogc` one has the EPSG:5514 .prj as OGC WKT (`gdalsrsinfo -o wkt1`).
const zip = (name: string) =>
  arrayBuffer(readFileSync(`${import.meta.dirname}/testdata/${name}`));

describe('zipped shapefile', () => {
  it.each(['sjtsk-zone.zip', 'sjtsk-classic-zone.zip', 'sjtsk-ogc-zone.zip'])(
    'reads an S-JTSK multi-polygon into WGS 84, one feature (%s)',
    async (name) => {
      const features = (await parseDataBuffer(zip(name), name))?.features;

      expect(features).toHaveLength(1);

      const [feature] = features!;

      expect(feature!.properties).toMatchObject({
        Označenie: 'B5',
        Názov: 'Spálený grúnik',
      });

      expect(feature!.geometry.type).toBe('MultiPolygon');

      const { coordinates } = feature!.geometry as MultiPolygon;

      expect(coordinates.map((rings) => rings.length)).toEqual([2, 1]);

      // Within ~1 cm of where it was written from.
      const corners = coordinates.flat(2);

      expect(corners).toContainEqual([
        expect.closeTo(19.25, 7),
        expect.closeTo(49.49, 7),
      ]);

      expect(corners).toContainEqual([
        expect.closeTo(19.31, 7),
        expect.closeTo(49.5, 7),
      ]);
    },
  );

  it('pairs a layer’s files whatever their case', async () => {
    const renamed = Object.fromEntries(
      Object.entries(unzipSync(new Uint8Array(zip('sjtsk-zone.zip')))).map(
        ([name, bytes]) => [
          name.endsWith('.shp') ? name.toUpperCase() : name,
          bytes,
        ],
      ),
    );

    const features = (
      await parseDataBuffer(arrayBuffer(zipSync(renamed)), 'zone.zip')
    )?.features;

    expect(features?.[0]?.properties).toMatchObject({ Označenie: 'B5' });
  });

  it('reads a ZIP without a .shp as a KMZ', async () => {
    const kmz = zipSync({
      'doc.kml': strToU8(
        '<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark><Point><coordinates>17,48</coordinates></Point></Placemark></kml>',
      ),
    });

    const fc = await parseDataBuffer(arrayBuffer(kmz), 'a.kmz');

    expect(fc?.features[0]?.geometry.type).toBe('Point');
  });
});
