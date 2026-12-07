import {
  type DrawingStyle,
  makeDrawingStyle,
} from '@features/drawing/model/reducers/drawingSettingsReducer.js';
import { createReducer } from '@reduxjs/toolkit';
import { toggleColorizeLegend } from '@shared/colorizers/colorizeSettings.js';
import type { LabelVisibility } from '@shared/labelVisibility.js';
import type { TraceOutput } from '../traceServices.js';
import {
  dataViewerSetColorizeLegend,
  dataViewerSetImportSourceKey,
  dataViewerSetLabelSettings,
  dataViewerSetListSort,
  dataViewerSetShowInfo,
  dataViewerSetStyle,
  dataViewerSetTraceOutput,
} from './actions.js';

// Persisted track-viewer display preferences. A dedicated settings slice (not
// the transient track data), so they survive map clears without per-handler
// preservation.
export interface DataViewerSettingsState {
  // Style applied to imported track-viewer features that carry no style of
  // their own.
  style: DrawingStyle;
  labelVisibility: LabelVisibility;
  labelMinZoom: number | null;
  // Whether the colorize legend is shown; independent of the other tools.
  colorizeLegend: boolean;
  // The trace modal's last result; unset, it is chosen by the device.
  traceOutput: TraceOutput | null;
  /**
   * The property an import of several files or layers last named each
   * feature's one in, offered again; also preferred for coloring.
   */
  importSourceKey: string;
  /** The panel list's sort: a built-in one, or `prop:<key>` by a property. */
  listSort: string;
  /** More info is on. For the session only: left out of `persist`. */
  showInfo: boolean;
}

export const dataViewerSettingsInitialState: DataViewerSettingsState = {
  style: makeDrawingStyle('#0000ff', 4),
  labelVisibility: 'always',
  labelMinZoom: null,
  colorizeLegend: true,
  traceOutput: null,
  importSourceKey: 'file',
  listSort: 'order',
  showInfo: false,
};

export const dataViewerSettingsReducer = createReducer(
  dataViewerSettingsInitialState,
  (builder) =>
    builder
      .addCase(dataViewerSetStyle, (state, action) => {
        state.style = action.payload;
      })
      .addCase(dataViewerSetLabelSettings, (state, { payload }) => {
        state.labelVisibility = payload.visibility;
        state.labelMinZoom = payload.minZoom;
      })
      .addCase(dataViewerSetColorizeLegend, (state, { payload }) => {
        toggleColorizeLegend(state, payload);
      })
      .addCase(dataViewerSetTraceOutput, (state, action) => {
        state.traceOutput = action.payload;
      })
      .addCase(dataViewerSetListSort, (state, action) => {
        state.listSort = action.payload;
      })
      .addCase(dataViewerSetImportSourceKey, (state, action) => {
        state.importSourceKey = action.payload;
      })
      .addCase(dataViewerSetShowInfo, (state, action) => {
        state.showInfo = action.payload;
      }),
);
