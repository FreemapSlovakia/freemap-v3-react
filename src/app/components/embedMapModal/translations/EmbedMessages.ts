export type EmbedMessages = {
  intro: string;
  code: string;
  example: string;
  examples: string;
  dimensions: string;
  height: string;
  width: string;
  enableFeatures: string;
  enableSearch: string;
  enableMapSwitch: string;
  enableLocateMe: string;
  enableLegend: string;
  enableLookup: string;
  enableMapViewMenu: string;
  content: string;
  switchMaps: string;
  addMap: string;
  layerToolbars: string;
  toolbarsFull: string;
  toolbarsMinimal: string;
  toolbarsNone: string;
  viewshedFreeTier: (props: { extent: string }) => string;
  /** The prompt when the embedding page asks for a location and names none. */
  pickLocation: string;
};
