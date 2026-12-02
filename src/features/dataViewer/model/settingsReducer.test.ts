import { describe, expect, it } from 'vitest';
import { dataViewerSetColorizeLegend } from './actions.js';
import {
  dataViewerSettingsInitialState,
  dataViewerSettingsReducer,
} from './settingsReducer.js';

/** Pure reducer tests for the persisted track-viewer settings slice. */

describe('dataViewerSettingsReducer — colorize', () => {
  it('setColorizeLegend flips with no payload, honors an explicit value', () => {
    const flipped = dataViewerSettingsReducer(
      dataViewerSettingsInitialState,
      dataViewerSetColorizeLegend(undefined),
    );
    expect(flipped.colorizeLegend).toBe(
      !dataViewerSettingsInitialState.colorizeLegend,
    );

    const explicit = dataViewerSettingsReducer(
      dataViewerSettingsInitialState,
      dataViewerSetColorizeLegend(false),
    );
    expect(explicit.colorizeLegend).toBe(false);
  });
});
