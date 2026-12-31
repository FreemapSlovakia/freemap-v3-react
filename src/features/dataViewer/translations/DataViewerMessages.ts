import type { LineKind } from '@shared/components/FeaturePropertiesModal.js';
import type { JSX, ReactNode } from 'react';
import type { OsmGpxVisibility } from '../model/actions.js';

export type DataViewerMessages = {
  info: () => JSX.Element;
  upload: string;
  /** Label for a selected line without one: its kind, numbered among its kind. */
  unnamedTrack: (props: { n: number; kind: LineKind }) => string;
  /** The tool menu's simplification, which takes every loaded feature. */
  simplifyAll: string;
  moreInfo: string;
  /** Splits a multi-point, multi-polygon or collection into its members. */
  breakApart: string;
  saveAsMap: string;
  loginToSaveMap: string;
  /** A history step whose data this browser no longer keeps. */
  snapshotGone: string;
  /** This browser refused to keep the data, so a reload will not find it. */
  snapshotFailed: string;
  /** The dialog of one vertex's position and recorded values. */
  /** The map's context menu while drawing. */
  drawMenu: {
    /** Adds a point to the line drawn, or to the selected one, drawing on. */
    continueLine: string;
    continueArea: string;
    /** Adds the last point and ends the drawing. */
    endLine: string;
    endArea: string;
    deletePoint: string;
    /** On another line: joins the drawn or selected one to it, end to end. */
    join: string;
    splitLine: string;
    deleteLine: string;
    deleteArea: string;
    /** On the line being drawn, between its points. */
    insertPoint: string;
    /** The line's or polygon's selected point, to the place of the menu. */
    cutHole: string;
    deleteHole: string;
  };
  vertex: {
    menuItem: string;
    latitude: string;
    longitude: string;
    elevation: string;
    time: string;
    /** How many of a line's points have a value of a channel. */
    filled: (props: { filled: number; total: number }) => string;
    /** Under the fields: what clearing one does. */
    emptyHint: string;
    notANumber: string;
    outOfRange: string;
    /** A time before the previous point's or after the next one's. */
    timeOrder: string;
    /** Names of the per-point channels, by their key in the data. */
    channels: {
      heart: string;
      cads: string;
      atemps: string;
      wtemps: string;
      depths: string;
      speeds: string;
      courses: string;
      bearings: string;
      powers: string;
      accuracies: string;
      battery: string;
      gsmSignal: string;
    };
  };
  /** Cutting a track in two, or into the segments a paused recording left. */
  split: {
    action: string;
    /** Stands in for the track's name while the cut is being aimed. */
    pick: string;
    here: string;
  };
  /** Moving, turning and resizing the selected line or polygon as a whole. */
  move: {
    /** The menu item arming it. */
    action: string;
    /** What a drag does, and the distance dialog's confirmation. */
    move: string;
    rotate: string;
    scale: string;
    /** Flips it left to right at once. */
    mirror: string;
    /** The dialogs of exact numbers for each. */
    byDistance: string;
    byAngle: string;
    byPercent: string;
    angle: string;
    size: string;
    /** Confirms the angle or size dialog. */
    apply: string;
    done: string;
  };
  duplicate: string;
  /** Joining the selected track with another loaded one. */
  join: {
    action: string;
    asLine: string;
    asSegments: string;
    /** Stands in for the track's name while the other one is being picked. */
    pick: string;
    /** The same, armed from an end point: the other line's end is picked. */
    pickEnd: string;
    /** Asked before a join at ends that put recorded times out of order. */
    timesBroken: (props: { item: string }) => JSX.Element;
  };
  /** Uploading the loaded data as a GPS trace to the user's OSM account. */
  osmUpload: {
    menuItem: string;
    title: string;
    help: string;
    description: string;
    tags: string;
    tagsHint: string;
    tagsInvalid: string;
    visibility: string;
    visibilities: Record<OsmGpxVisibility, string>;
    visibilityHints: Record<OsmGpxVisibility, string>;
    upload: string;
    loginPrompt: string;
    connectPrompt: string;
    authorizePrompt: string;
    /** The permission was withdrawn between the modal's check and the upload. */
    reauthorize: string;
    success: (props: { url: string }) => JSX.Element;
  };
  /** Snapping a recorded track onto the routing graph. */
  match: {
    menuItem: string;
    title: string;
    help: string;
    transport: string;
    dataLoss: string;
    run: string;
    tooLong: string;
    tooShort: string;
    brokenSequence: string;
    offNetwork: string;
    partial: string;
  };
  details: {
    startTime: string;
    finishTime: string;
    duration: string;
    distance: string;
    avgSpeed: string;
    minEle: string;
    maxEle: string;
    uphill: string;
    downhill: string;
    durationValue: (props: { h: number; m: number }) => string;
    source: string;
    sourceOriginal: string;
    sourcePartial: string;
    sourceFilledGaps: string;
    sourceFilled: string;
  };
  /** Asked on importing several files: the property naming each one's. */
  sourcePrompt: {
    title: string;
    message: string;
    property: string;
    add: string;
    skip: string;
  };
  /** Coloring the features by a property's value. */
  propertyColorize: {
    /** Its row in the colorize menu. */
    option: string;
    title: string;
    property: string;
    value: string;
    /** Back to the palette's colors. */
    reset: string;
  };
  uploadModal: {
    title: string;
    drop: string;
    mergeTitle: string;
    existingData: string;
    mergeMessage: string;
    append: string;
    replace: string;
  };
  /** Tracing waterways from the terrain, or forests from LiDAR, within a polygon. */
  trace: {
    streams: string;
    forests: string;
    streamsHelp: string;
    forestsHelp: string;
    pixelSize: string;
    pixelSizeHint: string;
    threshold: string;
    minLength: string;
    simplify: string;
    classes: string;
    classNames: {
      lowVegetation: string;
      mediumVegetation: string;
      highVegetation: string;
      building: string;
      water: string;
    };
    output: string;
    outputJosm: string;
    outputOsm: string;
    outputGeojson: string;
    tooBig: (props: { max: string }) => string;
    run: string;
    /** Shown when opened by typing a trace phrase as a polygon's label. */
    legacy: (props: { phrase: string; item: string }) => JSX.Element;
  };
  elevationFill: {
    title: string;
    introNone: string;
    introPartial: string;
    introFull: string;
    /** `countries` wraps its label in the tooltip listing them. */
    premiumHiRes: (
      premiumLink: (label: ReactNode) => ReactNode,
      countries: (label: ReactNode) => ReactNode,
    ) => ReactNode;
    question: string;
    overrideAll: string;
    overrideAllDesc: string;
    fillMissing: string;
    fillMissingDesc: string;
    keep: string;
    keepDesc: string;
    add: string;
    clear: string;
    clearDesc: string;
    update: string;
    updatedToast: (props: { mode: 'missing' | 'all' | 'clear' }) => string;
  };
  fetchingError: (props: { err: unknown }) => string;
  /** Matching a track to the routing graph failed for a reason worth showing. */
  matchingError: (props: { err: unknown }) => string;
  osmUploadError: (props: { err: unknown }) => string;
  loadingError: string;
  onlyOne: string;
  invalidFormat: string;
  someFilesFailed: (props: { names: string }) => string;
};
