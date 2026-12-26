import storage from 'local-storage-fallback';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getInitialState } from '../rootReducer.js';
import type { RootState } from '../store.js';
import { statePersistingMiddleware } from './statePersistingMiddleware.js';

/**
 * Characterization tests for the SAVE side. `persistSelectedState` is not
 * exported, so we drive it through the exported middleware and read back the
 * serialized `store` key. This pins exactly which fields get persisted — the
 * counterpart contract to `getInitialState`'s rehydration.
 */

const premiumDate = new Date('2026-05-17T12:00:48.000Z');

// Only the fields `persistSelectedState` reads need to be present; cast through
// `unknown` since we're deliberately building a partial RootState.
function makeState(): RootState {
  return {
    l10n: { chosenLanguage: 'sk', language: 'en' },
    main: { hiddenInfoBars: { foo: 1 }, shownInfoBars: { foo: 2 } },
    homeLocation: { places: [{ id: 3, name: 'A', lat: 1, lon: 2 }] },
    // In state but not persisted (no PERSIST entry).
    location: {
      locate: true,
      location: {
        lat: 1,
        lon: 2,
        accuracy: 5,
        heading: null,
        speed: null,
        at: 0,
      },
    },
    locationSettings: { headingSource: 'compass', showBearingLine: false },
    cookieConsent: { cookieConsentResult: true, analyticCookiesAllowed: false },
    drawingSettings: {
      style: {
        color: '#0000ff',
        fillColor: '#0000ff33',
        width: 4,
        markerType: 'pin',
        dashArray: [],
        lineCap: 'round',
        lineJoin: 'round',
      },
      recentColors: ['#ff0000'],
    },
    objectsSettings: { selectedIcon: 'pin', color: '#d00000' },
    routePlanner: {
      transportType: 'hiking',
      milestones: false,
    },
    routePlannerSettings: {
      colorizeBy: null,
      colorizeLegend: true,
    },
    auth: {
      user: {
        authProviders: ['osm'],
        authToken: 'tok',
        credits: 0,
        email: 'a@b.c',
        description: null,
        id: 1,
        coordinates: null,
        name: 'Tester',
        premiumExpiration: premiumDate,
        sendGalleryEmails: false,
        hasPicture: false,
      },
    },
    map: {
      layersSettings: {},
      lat: 48,
      lon: 17,
      zoom: 8,
      layers: ['X'],
      customLayers: [],
      legacyMapWarningSuppressions: [],
      layerSetups: { h: { opacity: 0.5 } },
      presets: [],
      linkPresets: [],
      maxZoom: 20,
      resolutionScale: null,
      featureScale: 1,
      zoomSnap: 0.5,
      // Not saved: a reload must not open on features nobody can see.
      featuresHidden: true,
      hiddenFeatures: ['data'],
    },
    gallerySettings: {
      colorizeBy: null,
      recentTags: [{ id: 1, name: 'x' }],
      showDirection: true,
      showLegend: true,
      premium: true,
      filter: { tag: 'x', takenAtFrom: new Date('2026-01-02T00:00:00.000Z') },
    },
    eventsSettings: {
      colorizeBy: 'when',
      showLegend: true,
      listSort: 'date',
      listInView: false,
      listTraits: ['distance'],
      filter: { within: '1w', transport: ['hiking'] },
    },
    mapDetails: { excludeSources: [] },
    weatherRadarSettings: { showNowcast: false },
    mapFeaturesSettings: {
      order: ['route', 'data'],
      opacity: { route: 0.5 },
    },
    elevationSettings: {
      despikeWindow: 25,
      ditchFillWindow: 25,
      gradeWindow: 50,
    },
    searchSettings: {
      resultStyle: {
        color: '#3388ff',
        fillColor: '#3388ff33',
        width: 5,
        markerType: 'pin',
        dashArray: [],
        lineCap: 'round',
        lineJoin: 'round',
      },
    },
    trackViewerSettings: {
      style: {
        color: '#0000ff',
        fillColor: '#0000ff33',
        width: 4,
        markerType: 'pin',
        dashArray: [],
        lineCap: 'round',
        lineJoin: 'round',
      },
      colorizeLegend: false,
    },
    trackingSettings: {
      colorizeBy: 'speed',
      colorizeLegend: true,
      showLine: false,
      showPoints: false,
    },
    gpsRecorderSettings: {
      intervalMs: 2000,
      minDistanceM: 5,
      maxAccuracyM: 30,
      priority: 'balanced',
      splitGapS: 120,
      feedLocation: false,
      keepScreenAwake: true,
      style: {
        color: '#ff0000',
        fillColor: '#ff000033',
        width: 4,
        markerType: 'pin',
        dashArray: [],
        lineCap: 'round',
        lineJoin: 'round',
      },
    },
  } as unknown as RootState;
}

// Invoke the middleware with a stubbed store API and an identity `next`.
function runMiddleware(state: RootState) {
  const api = {
    getState: () => state,
    dispatch: (action: unknown) => action,
  };

  return statePersistingMiddleware(api as never)((action: unknown) => action)({
    type: 'test',
  });
}

beforeEach(() => {
  storage.clear();
  window.fmEmbedded = false;
});

afterEach(() => {
  storage.clear();
  window.fmEmbedded = false;
});

describe('statePersistingMiddleware — what gets persisted', () => {
  it('serializes exactly the curated subset of state', () => {
    runMiddleware(makeState());

    const saved = JSON.parse(storage.getItem('store') ?? 'null');

    expect(saved).toEqual({
      l10n: { chosenLanguage: 'sk' },
      main: { hiddenInfoBars: { foo: 1 }, shownInfoBars: { foo: 2 } },
      homeLocation: { places: [{ id: 3, name: 'A', lat: 1, lon: 2 }] },
      cookieConsent: {
        cookieConsentResult: true,
        analyticCookiesAllowed: false,
      },
      drawingSettings: {
        style: {
          color: '#0000ff',
          fillColor: '#0000ff33',
          width: 4,
          markerType: 'pin',
          dashArray: [],
          lineCap: 'round',
          lineJoin: 'round',
        },
        recentColors: ['#ff0000'],
      },
      objectsSettings: { selectedIcon: 'pin', color: '#d00000' },
      routePlanner: {
        transportType: 'hiking',
        milestones: false,
      },
      routePlannerSettings: {
        colorizeBy: null,
        colorizeLegend: true,
      },
      auth: {
        user: {
          authProviders: ['osm'],
          authToken: 'tok',
          credits: 0,
          email: 'a@b.c',
          description: null,
          id: 1,
          coordinates: null,
          name: 'Tester',
          // Date serialized to ISO string (the toISOString() branch).
          premiumExpiration: '2026-05-17T12:00:48.000Z',
          sendGalleryEmails: false,
          hasPicture: false,
        },
      },
      map: {
        layersSettings: {},
        lat: 48,
        lon: 17,
        zoom: 8,
        layers: ['X'],
        customLayers: [],
        legacyMapWarningSuppressions: [],
        layerSetups: { h: { opacity: 0.5 } },
        presets: [],
        linkPresets: [],
        maxZoom: 20,
        resolutionScale: null,
        featureScale: 1,
        zoomSnap: 0.5,
      },
      locationSettings: { headingSource: 'compass', showBearingLine: false },
      gallerySettings: {
        colorizeBy: null,
        recentTags: [{ id: 1, name: 'x' }],
        showDirection: true,
        showLegend: true,
        premium: true,
        filter: 'gallery-tag=x&gallery-taken-at-from=2026-01-02',
      },
      // The filter as its URL parameters.
      eventsSettings: {
        colorizeBy: 'when',
        showLegend: true,
        listSort: 'date',
        listInView: false,
        listTraits: ['distance'],
        filter: { 'events-within': '1w', 'events-transport': 'hiking' },
      },
      mapDetails: { excludeSources: [] },
      elevationSettings: {
        despikeWindow: 25,
        ditchFillWindow: 25,
        gradeWindow: 50,
      },
      searchSettings: {
        resultStyle: {
          color: '#3388ff',
          fillColor: '#3388ff33',
          width: 5,
          markerType: 'pin',
          dashArray: [],
          lineCap: 'round',
          lineJoin: 'round',
        },
      },
      trackViewerSettings: {
        style: {
          color: '#0000ff',
          fillColor: '#0000ff33',
          width: 4,
          markerType: 'pin',
          dashArray: [],
          lineCap: 'round',
          lineJoin: 'round',
        },
        colorizeLegend: false,
      },
      trackingSettings: {
        colorizeBy: 'speed',
        colorizeLegend: true,
        showLine: false,
        showPoints: false,
      },
      gpsRecorderSettings: {
        intervalMs: 2000,
        minDistanceM: 5,
        maxAccuracyM: 30,
        priority: 'balanced',
        splitGapS: 120,
        feedLocation: false,
        keepScreenAwake: true,
        style: {
          color: '#ff0000',
          fillColor: '#ff000033',
          width: 4,
          markerType: 'pin',
          dashArray: [],
          lineCap: 'round',
          lineJoin: 'round',
        },
      },
      weatherRadarSettings: { showNowcast: false },
      // Not what is hidden, which a reload shows again.
      mapFeaturesSettings: {
        order: ['route', 'data'],
        opacity: { route: 0.5 },
      },
    });
  });

  it('persists exactly this set of top-level slices (anti-drift guard)', () => {
    // If a new persisted slice is added, update `makeState` + the expected blob
    // above AND this list — otherwise this fails loudly instead of the snapshot
    // silently ignoring the new key.
    runMiddleware(makeState());

    const saved = JSON.parse(storage.getItem('store') ?? 'null');

    expect(Object.keys(saved).sort()).toEqual(
      [
        'auth',
        'cookieConsent',
        'drawingSettings',
        'homeLocation',
        'l10n',
        'locationSettings',
        'main',
        'map',
        'mapDetails',
        'eventsSettings',
        'gallerySettings',
        'objectsSettings',
        'routePlanner',
        'routePlannerSettings',
        'searchSettings',
        'elevationSettings',
        'trackViewerSettings',
        'trackingSettings',
        'gpsRecorderSettings',
        'weatherRadarSettings',
        'mapFeaturesSettings',
      ].sort(),
    );
  });

  it('does NOT persist the `location` slice', () => {
    // `location` has no PERSIST entry, so it is neither saved nor rehydrated.
    runMiddleware(makeState());

    const saved = JSON.parse(storage.getItem('store') ?? 'null');

    expect(saved).not.toHaveProperty('location');
  });

  it('serializes a null premiumExpiration as null', () => {
    const state = makeState();

    (state.auth.user as { premiumExpiration: Date | null }).premiumExpiration =
      null;

    runMiddleware(state);

    const saved = JSON.parse(storage.getItem('store') ?? 'null');

    expect(saved.auth.user.premiumExpiration).toBeNull();
  });

  it('does NOT write while cookieConsentResult is null', () => {
    const state = makeState();

    (
      state.cookieConsent as { cookieConsentResult: boolean | null }
    ).cookieConsentResult = null;

    runMiddleware(state);

    expect(storage.getItem('store')).toBeNull();
  });

  it('does NOT write when embedded', () => {
    window.fmEmbedded = true;

    runMiddleware(makeState());

    expect(storage.getItem('store')).toBeNull();
  });
});

describe('statePersistingMiddleware — writing only on a real change', () => {
  it('does NOT write again when no persisted slice changed', () => {
    const state = makeState();

    runMiddleware(state);

    expect(storage.getItem('store')).not.toBeNull();

    storage.clear();

    runMiddleware(state);

    expect(storage.getItem('store')).toBeNull();
  });

  it('does NOT write when only an unpersisted slice changed', () => {
    const state = makeState();

    runMiddleware(state);

    storage.clear();

    runMiddleware({ ...state, location: { ...state.location, locate: false } });

    expect(storage.getItem('store')).toBeNull();
  });

  it('writes again once a persisted slice changes', () => {
    const state = makeState();

    runMiddleware(state);

    storage.clear();

    runMiddleware({
      ...state,
      homeLocation: {
        ...state.homeLocation,
        places: [{ id: 3, name: 'A', lat: 9, lon: 9 }],
      },
    });

    expect(storage.getItem('store')).toContain('"lat":9');
  });
});

describe('save → rehydrate round-trip', () => {
  it('persisted slices survive a save followed by getInitialState', () => {
    runMiddleware(makeState());

    const initial = getInitialState();

    expect(initial.l10n?.chosenLanguage).toBe('sk');
    expect(initial.main?.hiddenInfoBars).toEqual({ foo: 1 });
    expect(initial.main?.shownInfoBars).toEqual({ foo: 2 });
    expect(initial.homeLocation?.places).toEqual([
      { id: 3, name: 'A', lat: 1, lon: 2 },
    ]);
    expect(initial.cookieConsent?.cookieConsentResult).toBe(true);
    expect(initial.objectsSettings?.selectedIcon).toBe('pin');
    expect(initial.objectsSettings?.color).toBe('#d00000');
    expect(initial.routePlanner?.transportType).toBe('hiking');
    expect(initial.map?.layers).toEqual(['X']);
    expect(initial.map?.zoom).toBe(8);
    expect(initial.map?.zoomSnap).toBe(0.5);
    expect(initial.gallerySettings?.recentTags).toEqual([{ id: 1, name: 'x' }]);
    // The filters round-trip, the photo filter's dates as dates.
    expect(initial.gallerySettings?.filter.tag).toBe('x');
    expect(initial.gallerySettings?.filter.takenAtFrom).toEqual(
      new Date('2026-01-02T00:00:00.000Z'),
    );
    expect(initial.eventsSettings?.filter).toEqual({
      within: '1w',
      transport: ['hiking'],
    });
    // trackViewerSettings round-trips through save → rehydrate (non-default).
    expect(initial.trackViewerSettings?.colorizeLegend).toBe(false);
    // trackingSettings round-trips through save → rehydrate. The display prefs
    // are non-default here on purpose: with the fixture's defaults they would
    // round-trip even if they were dropped from the schema or the persist call.
    expect(initial.trackingSettings?.colorizeBy).toBe('speed');
    expect(initial.trackingSettings?.showLine).toBe(false);
    expect(initial.trackingSettings?.showPoints).toBe(false);
    // gpsRecorderSettings round-trips both halves: what the recorder is asked
    // for, and what only this app acts on.
    expect(initial.gpsRecorderSettings?.priority).toBe('balanced');
    expect(initial.gpsRecorderSettings?.maxAccuracyM).toBe(30);
    expect(initial.gpsRecorderSettings?.splitGapS).toBe(120);
    expect(initial.gpsRecorderSettings?.['feedLocation']).toBe(false);
    // Non-default in the fixture, so a key dropped from the schema or the
    // persist call shows up here as a default.
    expect(initial.weatherRadarSettings?.showNowcast).toBe(false);

    // premiumExpiration round-trips Date → ISO string → Date.
    expect(initial.auth?.user?.premiumExpiration).toBeInstanceOf(Date);
    expect((initial.auth?.user?.premiumExpiration as Date)?.toISOString()).toBe(
      premiumDate.toISOString(),
    );
  });
});
