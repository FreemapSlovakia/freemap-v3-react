import { makeSlot } from '@shared/storeSlot.js';

const slot = makeSlot<number>(Object.is);

/** Called by the map as its size, layers or projection change the limit. */
export const setLowestZoom = slot.set;

/** The least zoom (the store's) the map can reach now, mostly off the step. */
export const useLowestZoom = () => slot.useValue() ?? 0;
