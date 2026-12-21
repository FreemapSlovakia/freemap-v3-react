import type { JSX } from 'react';
import type { CustomLayerOrder, ExtraLayer } from '../model/types.js';

export type MapToDocumentExportMessages = {
  exportError: (props: { err: unknown }) => string;
  cancelExportTitle: string;
  cancelExportQuestion: string;
  discardExportTitle: string;
  discardExportQuestion: string;
  area: string;
  format: string;
  layersTitle: string;
  mapDataTitle: string;
  mapTitle: string;
  layers: Record<ExtraLayer, string>;
  background: string;
  noBackground: string;
  noBackgroundHint: string;
  groundCover: string;
  baseMap: string;
  buildings: string;
  lossless: string;
  lossy: string;
  quality: string;
  sizeTitle: string;
  zoom: string;
  printScale: string;
  printSize: string;
  mapScale: string;
  imageSize: string;
  lock: string;
  unlock: string;
  scaleFollowsZoom: string;
  /** Computed values in bold. */
  symbolSize: (props: { percent: number }) => JSX.Element;
  /** `stretch` is formatted, `null` when a tile pixel is an image pixel. */
  backgroundTiles: (props: {
    zoom: number;
    stretch: string | null;
    larger: boolean;
  }) => JSX.Element;
  pixelPerfect: string;
  pixelPerfectHint: string;
  pixelPerfectLocked: string;
  /** `zoom` is the highest that fits, or `null` when none does. */
  tooLarge: (props: { zoom: number | null }) => string;
  customLayerOrder: string;
  orders: Record<CustomLayerOrder, string>;
  decorations: string;
  scaleBar: string;
  northArrow: string;
  attribution: string;
  logo: string;
  legend: string;
  legendWidens: string;
  webpTooLarge: string;
  northArrowLetter: string;
  glow: string;
  labelTitle: string;
  ready: string;
  readyCredits: string;
  readyCreditsNone: string;
  readyUnknownSources: string;
  copyCredits: string;
  openInNewTab: string;
  savedCredits: (props: { credits: string }) => string;
};
