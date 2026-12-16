import type { UnknownAction } from '@reduxjs/toolkit';
import { mapRefocus, mapSetLocalPrefs } from './model/actions.js';
import type { MapState } from './model/reducer.js';

const PITCH_3D = 60;

/** Tilts a flat map and gives it a relief to stand on if it has none. */
export function showIn3d({
  pitch,
  terrain3dModel,
}: Pick<MapState, 'pitch' | 'terrain3dModel'>): UnknownAction[] {
  return [
    ...(terrain3dModel === 'none'
      ? [mapSetLocalPrefs({ terrain3dModel: 'dtm' })]
      : []),
    ...(pitch === 0 ? [mapRefocus({ pitch: PITCH_3D })] : []),
  ];
}
