import {
  closeTool,
  convertToDrawing,
  openTool,
  selectFeature,
} from '@app/store/actions.js';
import { changesetsInspect } from '@features/changesets/model/actions.js';
import {
  dataViewerDetachHole,
  dataViewerDrawStop,
  dataViewerMakeHole,
  dataViewerSetData,
} from '@features/dataViewer/model/actions.js';
import { mapsLoaded } from '@features/myMaps/model/actions.js';
import {
  objectsSetResult,
  setDetailsShown,
} from '@features/objects/model/actions.js';
import {
  type SearchResult,
  searchKeepResult,
  searchSelectResult,
  searchUnselectResult,
} from '@features/search/model/actions.js';
import type { Action } from '@reduxjs/toolkit';
import type { Feature, FeatureCollection } from 'geojson';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type MainState, mainInitialState, mainReducer } from './reducer.js';

/**
 * The open-tool state machine in the main reducer. Rules pinned here: at most
 * one map-click tool is open and opening another replaces it, toolbar-only
 * tools accumulate, and taking the map-click slot from another tool drops the
 * selection unless the tool opened is the one the selected feature belongs to.
 */

const run = (...actions: Action[]): MainState =>
  actions.reduce(mainReducer, mainInitialState);

const aLine = { type: 'feature', id: 0 } as const;

const aResult = {
  id: { type: 'osm', elementType: 'node', id: 1 },
} as SearchResult;

const anotherResult = {
  id: { type: 'osm', elementType: 'way', id: 2 },
} as SearchResult;

beforeEach(() => {
  window.fmEmbedded = false;
});

afterEach(() => {
  window.fmEmbedded = false;
});

describe('openTool', () => {
  it('opens a map-click tool into the map-click slot', () => {
    const s = run(openTool('route-planner'));

    expect(s.mapTool).toBe('route-planner');
    expect(s.panelTools).toEqual([]);
  });

  it('opens a toolbar-only tool beside the map-click one', () => {
    const s = run(openTool('route-planner'), openTool('objects'));

    expect(s.mapTool).toBe('route-planner');
    expect(s.panelTools).toEqual(['objects']);
  });

  it('keeps toolbar-only tools open alongside each other, in the order opened', () => {
    const s = run(
      openTool('objects'),
      openTool('tracking'),
      openTool('import-file'),
    );

    expect(s.panelTools).toEqual(['objects', 'tracking', 'import-file']);
  });

  it('replaces the open map-click tool — only one of them owns the clicks', () => {
    const s = run(openTool('route-planner'), openTool('draw-points'));

    expect(s.mapTool).toBe('draw-points');
  });

  it('opens an already open tool only once', () => {
    const s = run(openTool('objects'), openTool('objects'));

    expect(s.panelTools).toEqual(['objects']);
  });

  it('does nothing while embedded', () => {
    window.fmEmbedded = true;

    const s = run(openTool('route-planner'), openTool('objects'));

    expect(s.mapTool).toBe(null);
    expect(s.panelTools).toEqual([]);
  });
});

describe('closeTool', () => {
  it('closes the named map-click tool', () => {
    const s = run(openTool('route-planner'), closeTool('route-planner'));

    expect(s.mapTool).toBe(null);
  });

  it('closes the named toolbar-only tool and leaves the others open', () => {
    const s = run(
      openTool('objects'),
      openTool('tracking'),
      closeTool('objects'),
    );

    expect(s.panelTools).toEqual(['tracking']);
  });

  it('leaves the map-click tool alone when a panel is closed', () => {
    const s = run(
      openTool('draw-lines'),
      openTool('tracking'),
      closeTool('tracking'),
    );

    expect(s.mapTool).toBe('draw-lines');
  });
});

describe('openTool and the selection', () => {
  it('drops the selection when an unrelated tool takes the map-click slot', () => {
    const s = run(selectFeature(aLine), openTool('route-planner'));

    expect(s.selection).toBe(null);
  });

  it('keeps the selection for the tool the feature belongs to', () => {
    for (const tool of ['draw-lines', 'draw-polygons'] as const) {
      const s = run(selectFeature(aLine), openTool(tool));

      expect(s.selection).toEqual(aLine);
    }
  });

  it('keeps the selection when a toolbar-only tool is opened', () => {
    // Opening one is no mode change — it takes no clicks off the map.
    const s = run(selectFeature(aLine), openTool('tracking'));

    expect(s.selection).toEqual(aLine);
  });

  it('keeps the selection when a tool is closed', () => {
    const s = run(
      openTool('objects'),
      selectFeature(aLine),
      closeTool('objects'),
    );

    expect(s.selection).toEqual(aLine);
  });

  it('keeps the selection when the open map-click tool is reopened', () => {
    const s = run(
      openTool('draw-lines'),
      selectFeature(aLine),
      openTool('draw-lines'),
    );

    expect(s.selection).toEqual(aLine);
  });
});

describe('selecting a feature', () => {
  it('leaves the open tool alone', () => {
    const s = run(openTool('route-planner'), selectFeature(aLine));

    expect(s.selection).toEqual(aLine);
    expect(s.mapTool).toBe('route-planner');
  });

  it('keeps the tool open when a search result is selected', () => {
    // The selection toolbar renders alongside the tool's own toolbar.
    const s = run(
      openTool('map-details'),
      searchSelectResult({ result: aResult }),
    );

    expect(s.selection).toEqual({ type: 'search', id: aResult.id });
    expect(s.mapTool).toBe('map-details');
  });

  it('clearing the result leaves the selection to whoever cleared it', () => {
    const s = run(
      searchSelectResult({ result: aResult }),
      selectFeature(null),
      searchSelectResult(null),
    );

    expect(s.selection).toBeNull();
  });

  it('the last result picked is the one acted upon', () => {
    const s = run(
      searchSelectResult({ result: aResult }),
      searchSelectResult({ result: anotherResult }),
    );

    expect(s.selection).toEqual({ type: 'search', id: anotherResult.id });
  });

  it('taking the acted-upon result off the map deselects it', () => {
    const s = run(
      searchSelectResult({ result: aResult }),
      searchUnselectResult(aResult.id),
    );

    expect(s.selection).toBeNull();
  });

  it('leaves the selection alone when another shown result goes', () => {
    const s = run(
      searchSelectResult({ result: aResult }),
      searchUnselectResult(anotherResult.id),
    );

    expect(s.selection).toEqual({ type: 'search', id: aResult.id });
  });
});

describe('detailsShown', () => {
  const quietPick = searchSelectResult({ result: aResult, details: false });

  it('a pick shows its details unless it says not to', () => {
    expect(run(searchSelectResult({ result: aResult })).detailsShown).toBe(
      true,
    );

    expect(run(quietPick).detailsShown).toBe(false);
  });

  it('a pick without details opens them when clicked on the map', () => {
    expect(
      run(quietPick, searchSelectResult({ result: aResult, tier: 'keep' }))
        .detailsShown,
    ).toBe(true);

    // Keeping it doesn't.
    expect(run(quietPick, searchKeepResult(aResult.id)).detailsShown).toBe(
      false,
    );

    // Another result is a new selection.
    expect(
      run(quietPick, searchSelectResult({ result: anotherResult }))
        .detailsShown,
    ).toBe(true);
  });

  it('picking it again never closes details opened', () => {
    expect(
      run(quietPick, searchSelectResult({ result: aResult }), quietPick)
        .detailsShown,
    ).toBe(true);
  });

  it('an element landing for the selection leaves it alone', () => {
    expect(
      run(quietPick, searchSelectResult({ result: aResult, select: false }))
        .detailsShown,
    ).toBe(false);
  });

  it('selecting again brings back details dismissed', () => {
    const selection = {
      type: 'objects',
      id: { type: 'osm', elementType: 'node', id: 1 },
    } as const;

    expect(
      run(selectFeature(selection), setDetailsShown(false)).detailsShown,
    ).toBe(false);

    expect(
      run(
        selectFeature(selection),
        setDetailsShown(false),
        selectFeature(selection),
      ),
    ).toMatchObject({ detailsShown: true });
  });

  it('a selection an embed ignores leaves it alone', () => {
    window.fmEmbedded = true;

    expect(
      run(
        searchSelectResult({ result: aResult }),
        setDetailsShown(false),
        selectFeature({ type: 'route-point', id: 0 }),
      ).detailsShown,
    ).toBe(false);
  });
});

describe('mapsLoaded', () => {
  const opened = (results: SearchResult[], merge = false) =>
    mapsLoaded({
      merge,
      meta: {} as Parameters<typeof mapsLoaded>[0]['meta'],
      data: { search: { results } } as Parameters<typeof mapsLoaded>[0]['data'],
    });

  it('lets go of a selected result the map replacing them lacks', () => {
    const picked = searchSelectResult({ result: aResult });

    expect(run(picked, opened([anotherResult])).selection).toBeNull();

    expect(run(picked, opened([aResult])).selection).toEqual({
      type: 'search',
      id: aResult.id,
    });

    // Merged, the result stays shown.
    expect(run(picked, opened([anotherResult], true)).selection).toEqual({
      type: 'search',
      id: aResult.id,
    });
  });
});

describe('changesetsInspect', () => {
  it('lets go of a selection with a panel, a history’s element included', () => {
    const event = selectFeature({ type: 'event', id: 'e1' });

    expect(run(event, changesetsInspect(7)).selection).toBeNull();

    expect(
      run(event, changesetsInspect(7, { fromHistory: true })).selection,
    ).toBeNull();
  });

  it("keeps a tool's own, such as a line being drawn", () => {
    const feature = selectFeature({ type: 'feature', id: 0 });

    expect(run(feature, changesetsInspect(7)).selection).toEqual({
      type: 'feature',
      id: 0,
    });
  });

  it('ending one drops its element and nothing else', () => {
    const element = selectFeature({ type: 'changeset-element', id: 'n1' });

    expect(run(element, changesetsInspect(null)).selection).toBeNull();

    const feature = selectFeature({ type: 'feature', id: 0 });

    expect(run(feature, changesetsInspect(null)).selection).toEqual({
      type: 'feature',
      id: 0,
    });
  });
});

describe('convertToDrawing', () => {
  it('closes the tool the conversion was reached for from', () => {
    const s = run(
      openTool('objects'),
      openTool('tracking'),
      convertToDrawing({ type: 'objects' }),
    );

    expect(s.panelTools).toEqual(['tracking']);
  });

  it('leaves the tool open when one object of many is converted', () => {
    // The other objects are still there for its toolbar to act on.
    const s = run(
      openTool('objects'),
      convertToDrawing({
        type: 'objects',
        id: { type: 'osm', elementType: 'node', id: 1 },
      }),
    );

    expect(s.panelTools).toEqual(['objects']);
  });

  it('leaves the tools alone when converting from a selection toolbar', () => {
    const s = run(
      openTool('objects'),
      convertToDrawing({
        type: 'search-result',
        id: { type: 'osm', elementType: 'node', id: 1 },
        tolerance: 0,
      }),
    );

    expect(s.panelTools).toEqual(['objects']);
  });
});

describe('objectsSetResult', () => {
  const anObject = { type: 'osm', elementType: 'node', id: 1 } as const;

  it('deselects an object that is no longer among the found ones', () => {
    // Nothing renders a toolbar for it, so the selection could be neither
    // reached nor let go of.
    const s = run(
      selectFeature({ type: 'objects', id: anObject }),
      objectsSetResult([]),
    );

    expect(s.selection).toBeNull();
  });

  it('keeps the selection while the object is still found', () => {
    const s = run(
      selectFeature({ type: 'objects', id: anObject }),
      objectsSetResult([
        { id: anObject, coords: { lat: 48, lon: 17 }, tags: {} },
      ]),
    );

    expect(s.selection).toEqual({ type: 'objects', id: anObject });
  });

  it('leaves another kind of selection alone', () => {
    const s = run(selectFeature(aLine), objectsSetResult([]));

    expect(s.selection).toEqual(aLine);
  });
});

describe('dataViewerSetData', () => {
  const line: Feature = {
    type: 'Feature',
    properties: null,
    geometry: { type: 'LineString', coordinates: [] },
  };

  const fc = (...features: Feature[]): FeatureCollection => ({
    type: 'FeatureCollection',
    features,
  });

  // What a fresh load selects instead is `dataViewerSetTrackDataProcessor`.
  it('drops a stale feature selection but leaves anything else selected', () => {
    expect(
      run(
        selectFeature({ type: 'feature', id: 3 }),
        dataViewerSetData({ trackGeojson: fc(line) }),
      ).selection,
    ).toBe(null);

    const tracked = { type: 'tracking', id: 'tok' } as const;

    expect(
      run(selectFeature(tracked), dataViewerSetData({ trackGeojson: fc(line) }))
        .selection,
    ).toEqual(tracked);
  });
});

describe('dataViewerDrawStop', () => {
  it('keeps the draw tool open — stopping only ends the drawing', () => {
    const s = run(openTool('draw-lines'), dataViewerDrawStop());

    expect(s.mapTool).toBe('draw-lines');
  });
});

describe('the selection across hole edits', () => {
  it('follows a polygon made a hole into its parent, which moves up', () => {
    const s = run(
      selectFeature({ type: 'feature', id: 1 }),
      dataViewerMakeHole({ index: 1, parent: 3 }),
    );

    expect(s.selection).toEqual({ type: 'feature', id: 2 });
  });

  it('moves a later feature up past the one that went', () => {
    const s = run(
      selectFeature({ type: 'feature', id: 4 }),
      dataViewerMakeHole({ index: 1, parent: 0 }),
    );

    expect(s.selection).toEqual({ type: 'feature', id: 3 });
  });

  it('follows a detached hole to the polygon it became', () => {
    const s = run(
      selectFeature({ type: 'feature', id: 2, part: 1 }),
      dataViewerDetachHole({ index: 2, part: 1 }),
    );

    expect(s.selection).toEqual({ type: 'feature', id: 3 });
  });

  it('renumbers a later hole and a later feature', () => {
    expect(
      run(
        selectFeature({ type: 'feature', id: 2, part: 2 }),
        dataViewerDetachHole({ index: 2, part: 1 }),
      ).selection,
    ).toEqual({ type: 'feature', id: 2, part: 1 });

    expect(
      run(
        selectFeature({ type: 'feature', id: 5 }),
        dataViewerDetachHole({ index: 2, part: 1 }),
      ).selection,
    ).toEqual({ type: 'feature', id: 6 });
  });
});
