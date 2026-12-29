export type ObjectsMessages = {
  source: string;
  elevation: string;
  terrain: {
    prominence: string;
    /** The lowest point on the way to higher ground. */
    keyCol: string;
    isolation: string;
    showRoute: string;
    hideRoute: string;
    /** Of a saddle, below the lower of the two areas it joins. */
    depth: string;
    /** The peak whose key col this saddle is. */
    keyColOf: string;
    showOnMap: string;
    /** Names the route once it is copied off the map. */
    route: string;
    /** At the highest ground near a peak node, rather than at the node. */
    summitElevation: string;
    saddleElevation: string;
    /** How far the summit or saddle point lies from the node's marker. */
    fromMarker: (props: { distance: string }) => string;
  };
  routeFetchError: (props: { err: unknown }) => string;
  moreGeneralTypes: string;
  openInOsm: string;
  osmHistory: string;
  history: string;
  /** Shows tags as raw OSM keys and values instead of readable names. */
  rawTags: string;
  openingHours: {
    open: string;
    closed: string;
    alwaysOpen: string;
    /** Of one day in the week. */
    allDay: string;
    /** Past an opening time given without a closing one. */
    probablyOpen: string;
    noClosingTime: string;
    /** Open only on a condition, which the tag's comment beside it tells. */
    conditional: string;
    /** `day` is empty for today, else a short weekday or date with a space. */
    opens: (props: { day: string; time: string }) => string;
    closes: (props: { day: string; time: string }) => string;
    now: (props: { time: string }) => string;
    closedFrom: (props: { time: string }) => string;
    closedUntil: (props: { time: string }) => string;
    /** To a state other than open and closed, named by its own label. */
    changes: (props: { state: string; day: string; time: string }) => string;
    inTime: (props: { duration: string }) => string;
    mayDiffer: (props: { holiday: string }) => string;
    holidaysUnknown: string;
    schoolHolidaysUnknown: string;
    regionalHolidaysUnknown: string;
    localTime: (props: { time: string; difference: string }) => string;
  };
  lowZoomAlert: {
    message: (props: { minZoom: number }) => string;
    zoom: string;
  };
  tooManyPoints: (props: { limit: number }) => string;
  fetchingError: (props: { err: unknown }) => string;
  markerShape: string;
  icon: {
    pin: string;
    ring: string;
    square: string;
  };
  showAsLookup: string;
  showAllAsLookup: string;
  tooManyForLookup: (props: { count: number; limit: number }) => string;
  style: {
    button: string;
    title: string;
  };
};
