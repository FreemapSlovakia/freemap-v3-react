import type { EmbedMessages } from './EmbedMessages.js';

const en: EmbedMessages = {
  code: 'Put the following code to your HTML page:',
  example: 'The result will look like this:',
  examples: 'More examples of embedded maps',
  dimensions: 'Dimensions',
  height: 'Height',
  width: 'Width',
  enableFeatures: 'Enable features',
  enableSearch: 'Search',
  enableMapSwitch: 'Map layer switch',
  enableLocateMe: 'Find me',
  enableLegend: 'Colorize legend',
  enableLookup: 'Lookup panel',
  enableMapViewMenu: '3D and globe menu',
  content: 'Show on the map',
  switchMaps: 'Maps in the map layer switch',
  addMap: 'Add a map',
  layerToolbars: 'Layer toolbars (viewshed, radar, photos, events)',
  toolbarsFull: 'Full',
  toolbarsMinimal: 'Name only',
  toolbarsNone: 'None',
  viewshedFreeTier: ({ extent }) =>
    `Visitors are not signed in, so the viewshed renders for them at ${extent}, as without premium.`,
};

export default en;
