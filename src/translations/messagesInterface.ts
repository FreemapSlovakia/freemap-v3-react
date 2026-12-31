import { HttpError, NetworkError } from '@app/httpRequest.js';
import type { SearchSource } from '@features/search/model/actions.js';
import type { DeepPartial } from '@shared/types/deepPartial.js';
import type { OsmFeatureId } from '@shared/types/featureId.js';
import type { JSX, ReactNode } from 'react';

type Err = { err: unknown };

export type Messages = {
  general: {
    iso: string;
    elevationProfile: string;
    save: string;
    cancel: string;
    modify: string;
    delete: string;
    remove: string;
    close: string;
    cancelAutoClose: string;
    collapse: string;
    expand: string;
    showMore: string;
    apply: string;
    exitFullscreen: string;
    fullscreen: string;
    yes: string;
    no: string;
    masl: string;
    /** Where one stands and looks from; names the elevation the marks report. */
    viewpoint: string;
    /** How high above the ground the eye is, shared by every terrain view. */
    eyeHeight: string;
    eyeHeightHint: string;
    /** How far such a view reaches. */
    maxVisibleDistance: string;
    /** Names a mark that opens what there is to say, rather than saying it. */
    info: string;
    /**
     * What the terrain model itself does and does not say, which is true of
     * every view rendered from it — the panorama's and the viewshed's alike.
     */
    terrain: {
      /** The big one: no trees and no buildings are in the model. */
      bareEarth: string;
      coverage: string;
    };
    copyCode: string;
    /** The Write/Preview switch of a Markdown text field. */
    markdown: {
      write: string;
      preview: string;
      hint: () => JSX.Element;
    };
    loading: string;
    /** The nearest named place, farther off than "at" it: `distance` as "2.3 km". */
    placeAway: (props: { name: string; distance: string }) => string;
    ok: string;
    preventShowingAgain: string;
    closeWithoutSaving: string;
    resetToDefaults: string;
    back: string;
    /** Why a number field is refusing what is typed: the bounds it accepts. */
    valueRange: (props: { min: ReactNode; max: ReactNode }) => JSX.Element;
    /** The same, where only a lower bound is refused and it is exclusive. */
    valueAbove: (props: { min: ReactNode }) => JSX.Element;
    /** Why a URL field is refusing what is typed. */
    invalidUrl: string;
    internalError: ({ ticketId }: { ticketId?: string }) => JSX.Element;
    processorError: (props: Err) => string;
    seconds: string;
    minutes: string;
    meters: string;
    createdAt: string;
    modifiedAt: string;
    actions: string;
    add: string;
    clear: string;
    convertToDrawing: string;
    toggleObjectType: string;
    copyToDrawing: string;
    copyTo: (props: { tool: ReactNode }) => JSX.Element;
    convertAllToDrawing: string;
    /** Names an app the feature is handed to, where nothing else says so. */
    openIn: (props: { what: ReactNode }) => JSX.Element;
    panoramaFromHere: string;
    viewshedFromHere: string;
    toposcopeFromHere: string;
    /** Turns the panorama already on screen to face this place. */
    lookAtInPanorama: string;
    /** Names the ⋮ menu a panel carries for the place it is about. */
    locationActions: string;
    convert: {
      geometry: string;
      pointOnly: string;
      fullGeometry: string;
      label: string;
      labelHint: string;
      labelMode: string;
      preview: string;
      labelTemplate: string;
      labelResolved: string;
      properties: string;
      noProperties: string;
      labelKeysKept: string;
    };
    simplify: {
      /** Names the action, the dialog and its confirm button. */
      title: string;
      /** Names the slider: how far a point may sit off the simplified line. */
      deviation: string;
      /** Reads where the slider sits at zero. */
      none: string;
      vertices: (props: { from: ReactNode; to: ReactNode }) => JSX.Element;
    };
    copyUrl: string;
    copyPageUrl: string;
    savingError: (props: Err) => string;
    loadError: (props: Err) => string;
    deleteError: (props: Err) => string;
    operationError: (props: Err) => string;
    saved: string;
    deleted: string;
    visual: string;
    drawingTool: string;
    /** The drawing tool's choice that draws nothing: clicks select instead. */
    noDrawingTool: string;
    copyOk: string;
    inAppBrowser: string;
    openInApp: string;
    openInSafari: string;
    copyLink: string;
    noCookies: () => JSX.Element;
    name: string;
    icon: string;
    iconChoose: string;
    iconNone: string;
    iconSearch: string;
    load: string;
    unknown: string;
    enablePopup: string;
    broadcastChannelUnsupported: string;
    componentLoadingError: string;
    offline: string;
    offlineUnavailable: string;
    offlineToolUnavailable: string;
    offlineNotice: string;
    connectionError: string;
    experimentalFunction: string;
    externalService: string;
    attribution: () => JSX.Element;
    unauthenticatedError: string;
    confirmation: string;
    export: string;
    success: string;
    expiration: string;
    privacyPolicy: string;
    termsOfService: string;
    refundPolicy: string;
    infoAndLegal: string;
    newOptionText: string;
    noOptionsText: string;
    deleteButtonText: string;
    accept: string;
  };
  generic: {
    color: string;
    size: string;
    weight: string;
    width: string;
  };
  theme: {
    light: string;
    dark: string;
    auto: string;
  };
  /**
   * The eight compass points, as the single letters written on a dial, a
   * compass strip or a north arrow.
   */
  cardinals: {
    n: string;
    ne: string;
    e: string;
    se: string;
    s: string;
    sw: string;
    w: string;
    nw: string;
  };
  /** Following or muting the emails about one event or photo. */
  mailWatch: {
    /** The bell's tooltip while the user gets the emails. */
    unwatch: string;
    watch: string;
    /** The account turns this kind of email off altogether. */
    disabled: string;
    /** The account has no confirmed address to send to. */
    noEmail: string;
    title: string;
    stopped: (props: {
      kind: 'event' | 'picture';
      title: string | null;
    }) => string;
    resumed: (props: {
      kind: 'event' | 'picture';
      title: string | null;
    }) => string;
    /** A saved events filter's emails of new events. */
    filterStopped: (props: { title: string }) => string;
    filterResumed: (props: { title: string }) => string;
    filterGone: string;
    undo: string;
    /** Stops them again, from a link used before. */
    stop: string;
    openEvent: string;
    openPhoto: string;
    settings: string;
    invalid: string;
    /** The link's event or photo has been deleted since. */
    gone: (kind: 'event' | 'picture') => string;
  };
  /** A comment thread, on a photo or an event. */
  comments: {
    none: string;
    /** Toast for a logged-out user touching the comment field. */
    login: string;
    placeholder: string;
    add: string;
    /** Beside an edited comment; its tooltip says when. */
    edited: string;
    /** Placeholders of a deleted comment, by who deleted it. */
    deleted: string;
    removedByOwner: { event: string; picture: string };
    removedByModerator: string;
    deleteTitle: string;
    deleteMessage: string;
  };
  selections: {
    drawPoints: string;
    drawLines: string;
    drawPolygons: string;
    drawPolygonHole: string;
    tracking: string;
    linePoint: string;
    polygonPoint: string;
    objects: string;
    event: string;
  };
  tools: {
    none: string;
    routePlanner: string;
    objects: string;
    photos: string;
    drawPoints: string;
    drawLines: string;
    drawPolygons: string;
    dataViewer: string;
    changesets: string;
    mapDetails: string;
    tracking: string;
    gpsRecorder: string;
    toposcope: string;
    panorama: string;
    myMap: string;
    myMaps: string;
  };
  mainMenu: {
    title: string;
    logOut: string;
    logIn: string;
    account: string;
    mapFeaturesExport: string;
    gpsDevicesMapExports: string;
    embedMap: string;
    offlineMapExport: string;
    supportUs: string;
    help: string;
    back: string;
    mapLegend: string;
    contacts: string;
    feedback: string;
    /** In the language menu: opens the feedback form on the translation. */
    translationFeedback: string;
    facebook: string;
    twitter: string;
    youtube: string;
    github: string;
    mastodon: string;
    googlePlay: string;
    appStore: string;
    automaticLanguage: string;
    mapToDocumentExport: string;
    terrainModel: string;
    osmWiki: string;
    wikiLink: string;
    status: string;
    language: string;
    manual: string;
  };
  main: {
    title: string;
    description: string;
    clearMap: string;
    close: string;
    closeTool: string;
    locateMe: string;
    /** Asks for the map click that places a saved place. */
    pickPlacePrompt: string;
    placeName: string;
    /** A place picker's item while the user has no places. */
    addPlace: string;
    locationError: string;
    locationNoSignal: string;
    headingSource: string;
    headingSources: Record<'none' | 'gps' | 'compass', string>;
    headingSourceHelp: string;
    bearingLine: string;
    bearingLineHelp: string;
    compassPermissionDenied: string;
    compassUnavailable: string;
    resetNorth: string;
    layFlat: string;
    tilt: string;
    compassDrag: string;
    zoomIn: string;
    zoomOut: string;
    devInfo: () => JSX.Element;
    copyright: string;
    infoBars: Record<string, () => JSX.Element>;
    cookieConsent: () => JSX.Element;
  };
  search: {
    inProgress: string;
    noResults: string;
    prompt: string;
    routeFrom: string;
    routeTo: string;
    fetchingError: (props: Err) => string;
    buttonTitle: string;
    placeholder: string;
    findPlace: string;
    result: string;
    showMore: string;
    recent: string;
    /** Caption of the user's saved places in the list. */
    places: string;
    keepOnMap: string;
    offlineHint: string;
    sources: Record<SearchSource, string>;
    /** What an element the query names by id is called before it is fetched. */
    osmElementTypes: Record<OsmFeatureId['elementType'], string>;
    commands: {
      caption: string;
      /**
       * Synonyms per command id, comma-separated. A command missing from here
       * is found by its label alone.
       */
      keywords: Record<string, string>;
    };
  };
  mapLayers: {
    showMore: string;
    showAll: string;
    filterMaps: string;
    noMapsFound: string;
    settings: string;
    layers: string;
    switch: string;
    photoFilterWarning: string;
    eventFilterWarning: string;
    interactiveLayerWarning: string;
    hiddenLayersWarning: string;
    minZoomWarning: (minZoom: number) => string;
    outsideViewWarning: string;
    offlineWarning: string;
    letters: Record<string, string>;
    customBase: string;
    /** Labels the collapsed list of terrain-model credits, followed by its count. */
    terrainModels: string;
    type: {
      map: string;
      data: string;
      photos: string;
      routing: string;
    };
    attr: Record<string, ReactNode>;
    mapManager: string;
    installedMaps: string;
    availableMaps: string;
    /** Ends the map menu's filtered list: its query, in the map manager. */
    allMatchesInManager: string;
    newCustomMap: string;
    activate: string;
    /** The panel listing what is on the map, and its toolbar button. */
    layersPanel: string;
    base: string;
    overlay: string;
    technology: string;
    technologies: {
      tile: string;
      maplibre: string;
      wms: string;
      parametricShading: string;
      color: string;
    };
    url: string;
    minZoom: string;
    maxNativeZoom: string;
    extraScales: string;
    scaleWithDpi: string;
    tiled: string;
    tiledHelp: string;
    layer: {
      layer: string;
      base: string;
      overlay: string;
    };
    preferences: string;
    /** Darker or lighter map layers, under the features. */
    brightness: string;
    /** A checkbox: all the features drawn over the map. */
    showFeatures: string;
    maxZoom: string;
    zoomSnap: string;
    zoomSnapFree: string;
    prefSections: {
      controls: string;
      display: string;
      labels: string;
      location: string;
    };
    dragRotation: string;
    dragRotationHints: {
      linear: string;
      circular: string;
      pointer: string;
    };
    dragRotations: {
      linear: string;
      circular: string;
      pointer: string;
    };
    zoomSnapHelp: string;
    zoomSnapWhen: string;
    pixelExact: string;
    pixelExactHelp: string;
    terrain3dModel: string;
    terrain3dModelNone: string;
    terrain3dModelNoneHint: string;
    terrain3dModelTerrain: string;
    terrain3dModelTerrainHint: string;
    terrain3dModelSurface: string;
    terrain3dModelSurfaceHint: string;
    terrain3dExaggeration: string;
    globe: string;
    featureScale: string;
    featureScaleHelp: string;
    featureScaleVector: string;
    featureScaleRaster: string;
    background: string;
    backgroundHelp: string;
    backgroundCheckerboard: string;
    labels: {
      language: string;
      languageHelp: string;
      app: string;
      local: string;
      latin: string;
      latinHelp: JSX.Element;
      both: string;
      bothHelp: JSX.Element;
    };
    lookupStyle: string;
    resetApp: string;
    resetAppConfirm: string;
    loadWmsLayers: string;
    serverNotResponding: (props: { name: string }) => JSX.Element;
    noWebGl: string;
    offlineMaps: string;
    browseCache: string;
    legacy: string;
    legacyMapWarning: (props: { from: string; to: string }) => JSX.Element;
  };
  elevationChart: {
    distance: string;
    ele: string;
    fetchError: (props: Err) => string;
    settings: string;
    settingsHelp: string;
    windowOff: string;
    windowWholeLine: string;
    despike: string;
    despikeHelp: string;
    ditchFill: string;
    ditchFillHelp: string;
    gradeWindow: string;
    gradeWindowHelp: string;
  };
  errorCatcher: {
    html: (ticketId?: string) => string;
    reload: string;
    loadInitialPage: string;
    resetLocalData: string;
  };
  mapCtxMenu: {
    centerMap: string;
    measurePosition: string;
    addPoint: string;
    startLine: string;
    startArea: string;
    queryFeatures: string;
    showPhotos: string;
    weatherForecast: string;
    /** The submenu of the items above, on a feature or while drawing. */
    thisPlace: string;
    /** What a group of items is about: their heading, so they don't name it. */
    about: {
      /** Being drawn. */
      drawnLine: string;
      drawnPolygon: string;
      selectedLine: string;
      line: string;
      polygon: string;
      hole: string;
      point: string;
      route: string;
      result: string;
      object: string;
      device: string;
    };
    /** A search or lookup result. */
    removeFromMap: string;
  };
  errorStatus: Record<number, string>;
};

export function addError(
  dpMessages: DeepPartial<Messages> | undefined,
  message: string,
  err: unknown,
): string {
  // The compiler makes them non-partial; undefined only before the global bundle loads.
  const messages = dpMessages as Messages | undefined;

  return (
    message +
    ': ' +
    (err instanceof HttpError
      ? (messages?.errorStatus[err.status] ?? err.status) +
        (err.body ? `: ${err.body}` : '')
      : !(err instanceof Error)
        ? String(err)
        : // `NetworkError` is our httpRequest transport failure; a raw `fetch()`
          // failure instead throws a bare `TypeError`. Both mean the request
          // never reached the server, so show a friendly connection message
          // rather than the raw browser text. (Display only — an unrelated
          // `TypeError` mislabeled here is cosmetic, never a logic error.)
          err instanceof NetworkError || err instanceof TypeError
          ? ((window.navigator.onLine === false
              ? messages?.general.offline
              : messages?.general.connectionError) ?? err.message)
          : err.message)
  );
}
