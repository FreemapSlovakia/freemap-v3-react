import { getMessages } from '@features/l10n/messagesStore.js';
import { addError } from '@/translations/messagesInterface.js';
import type { RoutePlannerMessages } from './RoutePlannerMessages.js';

const en: RoutePlannerMessages = {
  transportScope: {
    title: 'Apply to',
    route: 'Whole route',
    lastSection: 'Last part',
    next: 'New segments',
    leg: 'This segment',
    section: 'Whole part',
    sameTransport: 'Same transport',
  },
  leg: 'Route leg',
  manualTooltip: 'Connect following segment with direct line',
  ghParams: {
    tripParameters: 'Trip parameters',
    seed: 'Random seed',
    distance: 'Approximate distance',
    isochroneParameters: 'Isochrone parameters',
    buckets: 'Buckets',
    timeLimit: 'Time limit',
    distanceLimit: 'Distance limit',
    reverseFlow: 'Travel to the point',
    reverseFlowHint:
      'The rings then cover where a journey to this point can start; unchecked, where a journey from it can end. One-way streets and turn restrictions tell the two apart.',
  },
  milestones: 'Milestones',
  milestonesOff: 'Off',
  recompute: 'Recompute route',
  maxAlternatives: 'Max routes to offer',
  style: {
    menuItem: 'Route style',
    title: 'Route style',
    lineWidth: 'Line width',
    lineOpacity: 'Line opacity',
    markerOpacity: 'Marker opacity',
  },
  optimize: {
    label: 'Optimize order',
    fixedStart: 'Keep start fixed',
    fixedStartEnd: 'Keep start and finish fixed',
    roundtrip: 'Round trip (return to start)',
    free: 'Free (reorder all)',
  },
  start: 'Start',
  finish: 'Finish',
  stop: 'Stop',
  swap: 'Swap start and finish',
  menu: {
    addPoint: 'Continue to here',
    addPointBy: 'Continue to here by chosen transport',
    straightLine: 'By straight line to here',
    end: 'End here',
    setStart: 'Set as start',
    deletePoint: 'Delete point',
    insertPoint: 'Insert route point here',
  },
  point: {
    point: 'Route point',
    pick: 'Select on the map',
    inactive: 'Inactive',
    current: 'Your position',
    fromStart: 'Start position',
    fromFinish: 'Finish position',
  },
  itinerary: {
    title: 'Itinerary',
    button: 'Route details',
    weather: 'Weather',
    noDeparture: 'Set a departure time to see the weather along the route.',
  },
  turnByTurn: {
    label: 'Turn-by-turn',
    maneuvers: {
      depart: 'Start',
      continue: 'Continue',
      straight: 'Go straight',
      left: 'Turn left',
      right: 'Turn right',
      slightLeft: 'Bear left',
      slightRight: 'Bear right',
      sharpLeft: 'Turn sharp left',
      sharpRight: 'Turn sharp right',
      uturn: 'Make a U-turn',
      keepLeft: 'Keep left',
      keepRight: 'Keep right',
      merge: 'Merge',
      rampOn: 'Take the ramp',
      rampOff: 'Take the exit',
      roundabout: 'Enter the roundabout',
      exitRoundabout: 'Exit the roundabout',
    },
  },
  shaping: {
    label: 'Shaping point',
    hint: 'Only steers the route: no number, stop or time.',
    turnsBack: 'The route turns back here.',
    transportChanges: 'Not where the transport changes.',
  },
  waypointStop: {
    label: 'Stop',
    none: 'No stop',
    pause: 'Pause',
    overnight: 'Overnight',
    minutes: 'min',
    continueAt: 'Continue at',
    nights: 'Nights',
  },
  transportType: {
    car: 'Car',
    car4wd: 'Car (4WD)',
    carnotoll: 'Car (avoid tolls)',
    bike: 'Bicycle',
    ebike: 'E-bike',
    gravelbike: 'Gravel bike',
    foot: 'Walking',
    stroller: 'Stroller / wheelchair',
    hiking: 'Hiking',
    easyhike: 'Easy hiking',
    mtb: 'Mountain bike',
    racingbike: 'Racing bike',
    motorcycle: 'Motorcycle',
    manual: 'Straight line',
  },
  transportTypeLabel: 'Transport type',
  development: 'in development',
  mode: {
    route: 'Ordered',
    trip: 'Visiting places',
    roundtrip: 'Visiting places (roundtrip)',
    'routndtrip-gh': 'Roundtrip',
    isochrone: 'Isochrones',
  },
  modeLabel: 'Routing mode',
  alternative: 'Alternative',
  isochroneRing: 'Isochrone',
  distance: ({ value, diff }) => (
    <>
      Distance:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  elevation: ({ value }) => (
    <>
      Elevation: <b>{value}</b>
    </>
  ),
  climb: ({ value, diff }) => (
    <>
      Climb:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  tolled: ({ value }) => (
    <>
      Toll roads: <b>{value}</b>
    </>
  ),
  withStops: ({ duration }) => (
    <>
      With stops: <b>{duration}</b>
    </>
  ),
  arrival: ({ time }) => (
    <>
      Arrival: <b>{time}</b>
    </>
  ),
  passing: ({ time }) => (
    <>
      Passing at: <b>{time}</b>
    </>
  ),
  departure: ({ time }) => (
    <>
      Departure: <b>{time}</b>
    </>
  ),
  departureLabel: 'Departure',
  departureOff: 'Not set',
  departureHint: 'Off: no times and no weather along the route.',
  departureTime: 'Departure time',
  sunDeparture:
    'The sun is shown for the time each place on the route is passed, counted from the departure.',
  duration: ({ value, diff }) => (
    <>
      Duration:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  gpsError: 'Error getting your current location.',
  routeNotFound:
    'No route found. Try to change parameters or move the route points.',
  isochroneTooLarge:
    'The area is too large to compute. Please lower the time or distance limit.',
  routeOutOfArea: 'A route point lies outside the area route planning covers.',
  sunError: ({ err }) =>
    addError(getMessages()!, 'Error computing the sun along the route', err),
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Error finding the route', err),
};

export default en;
