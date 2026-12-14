import { useAppSelector } from '@shared/hooks/useAppSelector.js';

/** From this zoom, markers that can crowd a view (notes, changesets) keep their tooltips open; below it, on hover. */
const PERMANENT_LABELS_FROM_ZOOM = 14;

export const usePermanentLabels = () =>
  useAppSelector((state) => state.map.zoom >= PERMANENT_LABELS_FROM_ZOOM);
