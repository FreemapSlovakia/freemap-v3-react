import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import {
  panelStatePersists,
  toggleMapLayersPanel,
} from '../mapLayersPanelStore.js';
import { mapLayersPanelToggle } from './actions.js';

// The panel's state lives outside the store, so a key reaches it through here.
export const mapLayersPanelToggleProcessor: Processor<
  typeof mapLayersPanelToggle
> = {
  actionCreator: mapLayersPanelToggle,
  handle: ({ getState }) => {
    // An embed has no panel.
    if (window.fmEmbedded) {
      return;
    }

    toggleMapLayersPanel(panelStatePersists(getState()));
  },
};
