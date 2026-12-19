import type { MapBody } from '@shared/mapDefinitions.js';

const def: MapBody<'events'> = {
  // Below it the event markers hide, and the layer shows the zoom warning.
  minZoom: 7,
  zIndex: 8,
  attribution: [],
};

export default def;
