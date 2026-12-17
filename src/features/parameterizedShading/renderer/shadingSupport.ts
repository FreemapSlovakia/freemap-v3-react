import { makeSlot } from '@shared/storeSlot.js';

// The map runs on WebGL2, so a browser can shade unless the shading program
// fails to build in its context.
const unsupported = makeSlot<true>(Object.is);

/** The shading program can't build here; the map then asks the server. */
export function markShadingUnsupported(): void {
  unsupported.set(true);
}

/** Whether this browser can shade, found out as late as the first tile. */
export function useShadingSupported(): boolean {
  return !unsupported.useValue();
}
