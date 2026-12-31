import type { FeatureCollection } from 'geojson';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  activeMapToolSelector,
  armedModeSelector,
  askingCookieConsentSelector,
  drawingLinePolys,
  mapModeSelector,
  mouseCursorSelector,
  pickingModeSelector,
  selectingModeSelector,
  showGalleryPickerSelector,
  showGalleryViewerSelector,
  snappableSelector,
  trackGeojsonIsSuitableForElevationChart,
  trackingActiveTrackIdSelector,
  trackingTrackSelector,
} from './selectors.js';
import type { RootState } from './store.js';

/**
 * Pure selector tests. Each selector takes `RootState`; `makeState` builds a
 * minimal slice set with overridable per-test fields. Under Vitest the cursor
 * SVG imports resolve to '' (asset stub), so the pencil/marker cursors are
 * `url() <offset>, crosshair` — asserted by their distinctive offsets.
 */

type Overrides = Partial<Record<keyof RootState, Record<string, unknown>>>;

function makeState(o: Overrides = {}): RootState {
  return {
    main: {
      mapTool: null,
      panelTools: [],
      selection: undefined,
      ...o.main,
    },
    map: { layers: [], hiddenFeatures: [], ...o.map },
    homeLocation: { selectingHomeLocation: false, ...o.homeLocation },
    routePlanner: { pickMode: null, ...o.routePlanner },
    gallery: {
      pickingPositionForId: null,
      showPosition: false,
      activeImageId: null,
      ...o.gallery,
    },
    mapArea: { selecting: null, ...o.mapArea },
    mapLibrary: { preview: null, ...o.mapLibrary },
    toposcope: { pickingCenter: false, ...o.toposcope },
    panorama: { picking: null, ...o.panorama },
    viewshed: { pickingViewpoint: false, ...o.viewshed },
    weatherForecast: { picking: false, ...o.weatherForecast },
    events: { pickingStart: false, ...o.events },
    tracking: { tracks: [], ...o.tracking },
    trackViewer: {
      trackGeojson: null,
      joinWith: null,
      splitting: false,
      drawing: null,
      holeFor: null,
      ...o.trackViewer,
    },
    toasts: { toasts: {}, ...o.toasts },
  } as unknown as RootState;
}

beforeEach(() => {
  window.fmEmbedded = false;
});

afterEach(() => {
  window.fmEmbedded = false;
});

describe('pickingModeSelector', () => {
  it('is none by default', () => {
    expect(pickingModeSelector(makeState())).toBeNull();
  });

  it.each([
    [
      'selecting a home location',
      { homeLocation: { selectingHomeLocation: true } },
      'home-location',
    ],
    [
      'picking a gallery photo position',
      { gallery: { pickingPositionForId: 5 } },
      'gallery-position',
    ],
    [
      'showing a gallery photo position',
      { gallery: { showPosition: true } },
      'gallery-show-position',
    ],
    ['selecting a map area', { mapArea: { selecting: 'export' } }, 'map-area'],
    [
      'previewing a library map',
      { mapLibrary: { preview: { type: 'Z0003', restore: ['X'] } } },
      'map-library-preview',
    ],
    [
      'placing the toposcope centre',
      { toposcope: { pickingCenter: true } },
      'toposcope-center',
    ],
    [
      'placing the panorama viewpoint',
      { panorama: { picking: 'viewpoint' } },
      'panorama',
    ],
    [
      'placing the viewshed viewpoint',
      { viewshed: { pickingViewpoint: true } },
      'viewshed-viewpoint',
    ],
    [
      'picking an event start',
      { events: { pickingStart: true } },
      'event-start',
    ],
  ] as const)('names %s', (_, overrides, mode) => {
    expect(pickingModeSelector(makeState(overrides))).toBe(mode);
  });

  // Escape, the menu and the cursor all follow the one this returns.
  it('names the first listed should two be on', () => {
    const state = makeState({
      homeLocation: { selectingHomeLocation: true },
      gallery: { pickingPositionForId: 5 },
    });

    expect(pickingModeSelector(state)).toBe('gallery-position');
  });

  it('is none while a mode is armed on a feature', () => {
    const state = makeState({ trackViewer: { splitting: true } });

    expect(pickingModeSelector(state)).toBeNull();
    expect(selectingModeSelector(state)).toBe(true);
  });
});

describe('armedModeSelector', () => {
  it('is false by default', () => {
    expect(armedModeSelector(makeState())).toBe(false);
    expect(mapModeSelector(makeState())).toBe(false);
  });

  // The modes are armed on a selected feature, and its toolbar — the only way
  // to cancel them — rides that selection.
  const selected = { selection: { type: 'feature', id: 0 } };

  it.each([
    [
      'a track join',
      { main: selected, trackViewer: { joinWith: { featureIndex: 0 } } },
    ],
    ['an armed split', { main: selected, trackViewer: { splitting: true } }],
  ])('is true while %s waits for its click', (_what, overrides) => {
    expect(armedModeSelector(makeState(overrides))).toBe(true);
  });

  it('is false once the selection its toolbar rides has gone', () => {
    const state = makeState({ trackViewer: { splitting: true } });

    expect(armedModeSelector(state)).toBe(false);
    expect(mapModeSelector(state)).toBe(false);
  });

  it('counts towards the map being in a mode, as picking does', () => {
    const armed = makeState({
      main: selected,
      trackViewer: { splitting: true },
    });

    const picking = makeState({
      homeLocation: { selectingHomeLocation: true },
    });

    expect(mapModeSelector(armed)).toBe(true);
    expect(mapModeSelector(picking)).toBe(true);
  });
});

describe('activeMapToolSelector', () => {
  it('returns the selected tool when no picking mode is active', () => {
    const state = makeState({ main: { mapTool: 'draw-points' } });

    expect(activeMapToolSelector(state)).toBe('draw-points');
  });

  it('masks the tool to null while a picking mode owns the map', () => {
    const state = makeState({
      main: { mapTool: 'draw-points' },
      homeLocation: { selectingHomeLocation: true },
    });

    expect(activeMapToolSelector(state)).toBeNull();
  });
});

describe('showGalleryPickerSelector', () => {
  it('shows the picker with the gallery overlay on and no active map-click tool', () => {
    const state = makeState({
      map: { layers: ['X', 'I'] },
    });

    expect(showGalleryPickerSelector(state)).toBe(true);
  });

  it('hides the picker without the gallery overlay', () => {
    const state = makeState({
      map: { layers: ['X'] },
    });

    expect(showGalleryPickerSelector(state)).toBe(false);
  });

  it('hides the picker for an unrelated tool', () => {
    const state = makeState({
      main: { mapTool: 'route-planner' },
      map: { layers: ['I'] },
    });

    expect(showGalleryPickerSelector(state)).toBe(false);
  });

  it('hides the picker while a gallery position is being picked', () => {
    const state = makeState({
      main: { mapTool: 'photos' },
      map: { layers: ['I'] },
      gallery: { pickingPositionForId: 1 },
    });

    expect(showGalleryPickerSelector(state)).toBe(false);
  });
});

describe('showGalleryViewerSelector', () => {
  it('is true with an active image and no picking/showing in progress', () => {
    const state = makeState({ gallery: { activeImageId: 7 } });

    expect(showGalleryViewerSelector(state)).toBe(true);
  });

  it('is false without an active image', () => {
    expect(showGalleryViewerSelector(makeState())).toBe(false);
  });

  it('is false while showing a position', () => {
    const state = makeState({
      gallery: { activeImageId: 7, showPosition: true },
    });

    expect(showGalleryViewerSelector(state)).toBe(false);
  });
});

describe('mouseCursorSelector', () => {
  it('returns auto while showing a gallery position', () => {
    const state = makeState({ gallery: { showPosition: true } });

    expect(mouseCursorSelector(state)).toBe('auto');
  });

  it('returns auto while selecting a map area, set by its handles', () => {
    const state = makeState({ mapArea: { selecting: 'export' } });

    expect(mouseCursorSelector(state)).toBe('auto');
  });

  it('returns auto while previewing a library map, which picks nothing', () => {
    const state = makeState({
      mapLibrary: { preview: { type: 'Z0003', restore: ['X'] } },
    });

    expect(mouseCursorSelector(state)).toBe('auto');
  });

  it('returns crosshair while selecting a home location', () => {
    const state = makeState({ homeLocation: { selectingHomeLocation: true } });

    expect(mouseCursorSelector(state)).toBe('crosshair');
  });

  it('returns the pencil cursor while actively drawing a line', () => {
    const state = makeState({
      trackViewer: { drawing: { index: 0, part: 0 } },
    });

    expect(mouseCursorSelector(state)).toContain('1.5 20'); // pencil offset
  });

  it('returns the marker cursor for the draw-points tool', () => {
    const state = makeState({ main: { mapTool: 'draw-points' } });

    expect(mouseCursorSelector(state)).toContain('13.5 26'); // marker offset
  });

  it('returns help for the map-details tool', () => {
    const state = makeState({ main: { mapTool: 'map-details' } });

    expect(mouseCursorSelector(state)).toBe('help');
  });

  it('returns crosshair for route-planner only while a pick mode is active', () => {
    const picking = makeState({
      main: { mapTool: 'route-planner' },
      routePlanner: { pickMode: 'start' },
    });
    expect(mouseCursorSelector(picking)).toBe('crosshair');

    const idle = makeState({ main: { mapTool: 'route-planner' } });
    expect(mouseCursorSelector(idle)).toBe('auto');
  });

  it('returns auto by default', () => {
    expect(mouseCursorSelector(makeState())).toBe('auto');
  });
});

describe('tracking selectors', () => {
  it('trackingActiveTrackIdSelector reads the id from a tracking selection', () => {
    const state = makeState({
      main: { selection: { type: 'tracking', id: 'tok-1' } },
    });

    expect(trackingActiveTrackIdSelector(state)).toBe('tok-1');
  });

  it('trackingActiveTrackIdSelector is undefined for a non-tracking selection', () => {
    const state = makeState({
      main: { selection: { type: 'feature', id: 0 } },
    });

    expect(trackingActiveTrackIdSelector(state)).toBeUndefined();
  });

  it('trackingTrackSelector finds the active track by token', () => {
    const state = makeState({
      main: { selection: { type: 'tracking', id: 'b' } },
      tracking: {
        tracks: [
          { token: 'a', trackPoints: [] },
          { token: 'b', trackPoints: [] },
        ],
      },
    });

    expect(trackingTrackSelector(state)?.token).toBe('b');
  });

  it('trackingTrackSelector is undefined when nothing is selected', () => {
    const state = makeState({
      tracking: { tracks: [{ token: 'a', trackPoints: [] }] },
    });

    expect(trackingTrackSelector(state)).toBeUndefined();
  });
});

describe('selectingModeSelector', () => {
  it('is true for the null tool in a non-embedded, non-picking state', () => {
    expect(selectingModeSelector(makeState())).toBe(true);
  });

  it('is false when embedded', () => {
    window.fmEmbedded = true;

    expect(selectingModeSelector(makeState())).toBe(false);
  });

  it('is false for a map-interaction tool like draw-points', () => {
    const state = makeState({ main: { mapTool: 'draw-points' } });

    expect(selectingModeSelector(state)).toBe(false);
  });

  it('is true for route-planner only when not in a pick mode', () => {
    const idle = makeState({ main: { mapTool: 'route-planner' } });
    expect(selectingModeSelector(idle)).toBe(true);

    const picking = makeState({
      main: { mapTool: 'route-planner' },
      routePlanner: { pickMode: 'start' },
    });
    expect(selectingModeSelector(picking)).toBe(false);
  });
});

describe('drawingLinePolys', () => {
  it('is true for the active draw-lines and draw-polygons tools', () => {
    expect(
      drawingLinePolys(makeState({ main: { mapTool: 'draw-lines' } })),
    ).toBe(true);
    expect(
      drawingLinePolys(makeState({ main: { mapTool: 'draw-polygons' } })),
    ).toBe(true);
  });

  it('is true while a drawing is in progress with no tool open', () => {
    // Continuing an existing line keeps capturing clicks so points can still be
    // appended.
    expect(
      drawingLinePolys(
        makeState({ trackViewer: { drawing: { index: 0, part: 0 } } }),
      ),
    ).toBe(true);
  });

  it('is false while a picking mode owns the map', () => {
    const state = makeState({
      main: { mapTool: 'draw-lines' },
      homeLocation: { selectingHomeLocation: true },
    });

    expect(drawingLinePolys(state)).toBe(false);
  });

  it('is false while a drawing is in progress but a picking mode owns the map', () => {
    // The in-progress drawing must go inert while picking, otherwise the pick
    // click would also append a point to the line.
    const state = makeState({
      trackViewer: { drawing: { index: 0, part: 0 } },
      homeLocation: { selectingHomeLocation: true },
    });

    expect(drawingLinePolys(state)).toBe(false);
  });

  it('is false for an unrelated active tool', () => {
    expect(
      drawingLinePolys(makeState({ main: { mapTool: 'map-details' } })),
    ).toBe(false);
  });
});

describe('trackGeojsonIsSuitableForElevationChart', () => {
  const fc = (geometryType: string): FeatureCollection => ({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: { type: geometryType, coordinates: [] } as never,
      },
    ],
  });

  it('is true when the first feature is a LineString', () => {
    const state = makeState({
      trackViewer: { trackGeojson: fc('LineString') },
    });

    expect(trackGeojsonIsSuitableForElevationChart(state)).toBe(true);
  });

  it('is false for a non-LineString first feature', () => {
    const state = makeState({ trackViewer: { trackGeojson: fc('Point') } });

    expect(trackGeojsonIsSuitableForElevationChart(state)).toBe(false);
  });

  it('is false when there is no track geojson', () => {
    expect(trackGeojsonIsSuitableForElevationChart(makeState())).toBe(false);
  });
});

describe('snappableSelector', () => {
  const selected = (type: string, trackViewer = {}) => ({
    main: { selection: { type: 'feature', id: 0 } },
    trackViewer: {
      trackGeojson: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type, coordinates: [] },
            properties: {},
          },
        ],
      },
      ...trackViewer,
    },
  });

  it.each([
    ['nothing', {}, false],
    ['a line tool', { main: { mapTool: 'draw-lines' } }, true],
    ['a point tool', { main: { mapTool: 'draw-points' } }, true],
    ['the route planner', { main: { mapTool: 'route-planner' } }, true],
    [
      'a selected route point',
      { main: { selection: { type: 'route-point', id: 0 } } },
      true,
    ],
    [
      'a line drawn with no tool',
      { trackViewer: { drawing: { index: 0, part: 0 } } },
      true,
    ],
    ['a hole to be started', { trackViewer: { holeFor: 0 } }, true],
    ['a selected polygon', selected('Polygon'), true],
    ['a selected point', selected('Point'), true],
    ['a selected multi-point', selected('MultiPoint'), false],
    ['a line being split', selected('LineString', { splitting: true }), false],
  ])('with %s', (_, overrides, expected) => {
    expect(snappableSelector(makeState(overrides))).toBe(expected);
  });

  it('is false in an embed', () => {
    window.fmEmbedded = true;

    expect(
      snappableSelector(makeState({ main: { mapTool: 'route-planner' } })),
    ).toBe(false);
  });
});

describe('askingCookieConsentSelector', () => {
  it('is true when a cookieConsent toast is present', () => {
    const state = makeState({
      toasts: { toasts: { cookieConsent: { id: 'cookieConsent' } } },
    });

    expect(askingCookieConsentSelector(state)).toBe(true);
  });

  it('is false otherwise', () => {
    expect(askingCookieConsentSelector(makeState())).toBe(false);
  });
});
