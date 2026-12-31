import type { DrawingMessages } from './DrawingMessages.js';

const en: DrawingMessages = {
  modify: 'Properties',
  snapping: {
    label: 'Snapping',
    hint: ({ ctrl }) => (
      <>
        Points, including the control points of lines, polygons and routes, snap
        to what is on the map. Hold <kbd>{ctrl}</kbd> to turn it off for a
        moment, or on if it is off.
      </>
    ),
  },
  edit: {
    title: 'Properties',
    color: 'Color',
    fillColor: 'Fill color',
    label: 'Label',
    width: 'Width',
    hint: 'Enter starts a new line. To remove the label, leave this field empty.',
    pointKeys:
      'Write {p:name} to draw a property called name, and {location} for the position.',
    lineKeys:
      'Write {p:name} to draw a property called name, {length} for the length ({length_m}, {length_km}, {length_mi}), and {azimuth} for a straight two-point line.',
    polygonKeys:
      'Write {p:name} to draw a property called name, {area} for the area ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) and {perimeter} for the way round it ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Put a part in [square brackets] to write it only when everything inside it has a value: {p:name}[, {p:ele} m] leaves out the height where there is none.',
    shape: 'Shape',
    text: 'Text',
    or: 'or',
    textHint: 'Icon or up to 2 characters shown inside the marker.',
    type: 'Geometry type',
    kind: 'Kind',
    kindLine: 'Line',
    kindTrack: 'Recorded track',
    kindRoute: 'Planned route',
    kindHint:
      'A track or a route gets start and finish markers; a route exports to GPX as a route rather than a track.',
    style: 'Style',
    trackDetails: 'Track details',
    routeDetails: 'Route details',
    pointDetails: 'Waypoint details',
    pointType: 'Type',
    time: 'Time',
    elevation: 'Elevation',
    eleInvalid: 'Enter a number.',
    desc: 'Description',
    cmt: 'Comment',
    activityType: 'Activity type',
    source: 'Source',
    sourceHint:
      'Where the data comes from, such as the device that recorded it.',
    number: 'Number',
    numberInvalid: 'Enter a whole number.',
    detailsFilled: ({ n }) => `${n} filled`,
    channels: 'Per-point values',
    addChannel: 'Add value',
    removeChannel: 'Remove from the whole line',
    channelsHint:
      'An added value starts empty at every point; fill it in point by point in Point data.',
    dashArray: 'Dash style',
    lineCap: 'Line cap',
    lineCapRound: 'Round',
    lineCapButt: 'Butt',
    lineCapSquare: 'Square',
    lineJoin: 'Line join',
    lineJoinRound: 'Round',
    lineJoinMiter: 'Miter',
    lineJoinBevel: 'Bevel',
    properties: 'Properties',
    labelProperties: 'Properties:',
    propertyKey: 'Name',
    propertyValue: 'Value',
    propertyTypeText: 'Text',
    propertyTypeNumber: 'Number',
    propertyTypeMultiline: 'Multi-line text',
    propertyKeyMissing: 'Enter a name.',
    propertyKeyDuplicate: 'Another property has this name.',
    propertyNumberInvalid: 'Enter a number.',
    propertyJsonInvalid: 'This is not valid JSON.',
    removeProperty: 'Remove property',
    showLabel: 'Show label',
    labelVisibility: {
      always: 'Always',
      hover: 'On hover',
      selected: 'When selected',
      'hover-selected': 'On hover or selected',
    },
    labelMinZoom: 'Show label always from zoom',
    labelMinZoomNever: 'Never',
    currentZoom: ({ zoom }) => `Current zoom: ${zoom}`,
    different: '<different>',
    change: 'Change',
    keep: 'Keep',
  },
  batch: {
    title: 'Bulk properties',
    dialogTitle: ({ kind, count }) => `Bulk properties – ${kind} (${count})`,
    all: 'All features',
    points: 'All points',
    lines: 'All lines',
    polygons: 'All polygons',
  },
  continue: 'Continue',
  split: 'Split',
  stopDrawing: 'Stop drawing',
  defProps: {
    menuItem: 'Set default style',
    title: 'Default drawing style settings',
    applyToAll: 'Save and apply to all',
  },
  projection: {
    projectPoint: 'Project a new point',
    azimuth: 'Azimuth',
    distance: 'Distance',
    add: 'Add',
  },
  reverse: 'Reverse direction',
  cutHole: 'Cut out a hole',
  cutHoleHint: 'Draw the hole inside this polygon.',
  makeHole: 'Make a hole of the enclosing polygon',
  detachHole: 'Detach hole',
};

export default en;
