import type { ElevationModel } from '@features/map/model/layerSetup.js';
import { createAction } from '@reduxjs/toolkit';
import type { Feature, MultiPolygon, Polygon } from 'geojson';

export const downloadMap = createAction<{
  name: string;
  map: string;
  format: string;
  maxZoom: number;
  minZoom: number;
  scale: number;
  boundary: Feature<Polygon | MultiPolygon>;
  /** A shading map's: as `serializeShading` writes it. */
  shading?: { spec: string; opaque: boolean; model?: ElevationModel };
}>('DOWNLOAD_MAP');
