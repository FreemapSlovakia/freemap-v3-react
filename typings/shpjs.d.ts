declare module 'shpjs' {
  import type { FeatureCollection, GeoJsonProperties, Geometry } from 'geojson';

  type Bytes = ArrayBuffer | ArrayBufferView;

  /** `prj` is WKT or a proj4 definition; coordinates stay as they are without one. */
  export function parseShp(shp: Bytes, prj?: string): (Geometry | null)[];

  /** `cpg` names the encoding of the text fields. */
  export function parseDbf(
    dbf: Bytes,
    cpg?: Bytes | string,
  ): GeoJsonProperties[];

  export function combine(
    parts: [(Geometry | null)[], (GeoJsonProperties[] | undefined)?],
  ): FeatureCollection<Geometry | null>;
}
