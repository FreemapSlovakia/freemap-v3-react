import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import {
  type DragAt,
  useFeatureDrag,
} from '@features/map/maplibre/overlays/featureDrag.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { Feature } from 'geojson';
import { type ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { dataViewerTransform } from '../model/actions.js';
import {
  type Affine,
  featureCentre,
  rotationScaling,
  type TransformOp,
  transformFeature,
  translation,
} from '../transformFeature.js';

const SOURCE = 'fm-feature-mover';

const HIT_LAYERS = [
  `${SOURCE}/hit-fill`,
  `${SOURCE}/hit-line`,
  `${SOURCE}/hit-point`,
];

// Wider than the stroke, as the hit outlines are.
const HIT_WIDTH = 8;

// Shift-dragging a turn snaps to this many degrees.
const SNAP_DEGREES = 15;

const MIN_SCALE = 0.05;

/** A drag's cursor, by what it does, as Leaflet's `fm-transform-*`. */
const CURSORS: Record<TransformOp, string> = {
  move: 'move',
  rotate: 'grab',
  scale: 'nwse-resize',
};

type Props = {
  index: number;
  feature: Feature;
  weight: number;
  op: TransformOp;
};

/**
 * `FeatureMover` on the MapLibre map: while transforming is armed, an
 * invisible copy of the feature over the rest, dragged to move, turn or resize
 * it about its centre, as `op` says, its outcome outlined while dragged.
 */
export function MaplibreFeatureMover({
  index,
  feature,
  weight: rawWeight,
  op,
}: Props): ReactElement {
  const map = useMap().current?.getMap();

  // A 0 or negative stroke-width would make the dash pattern invalid.
  const weight = Math.max(rawWeight, 1);
  const dispatch = useDispatch();

  // The drag's outcome so far; the store hears it on the drop.
  const [transform, setTransform] = useState<Affine | null>(null);

  // Where the drag began on screen, and whether Shift was last down.
  const start = useRef<{ x: number; y: number } | null>(null);

  const snap = useRef(false);

  const transformTo = (to: DragAt): Affine | undefined => {
    const from = start.current;

    if (!map || !from) {
      return undefined;
    }

    if (op === 'move') {
      const { lat, lng } = map.unproject([from.x, from.y]);

      return translation([lng, lat], [to.lon, to.lat]);
    }

    const centre = featureCentre(feature);

    if (!centre) {
      return undefined;
    }

    const c = map.project(centre as [number, number]);

    const end = map.project([to.lon, to.lat]);

    const a = { x: from.x - c.x, y: from.y - c.y };

    const b = { x: end.x - c.x, y: end.y - c.y };

    if (op === 'rotate') {
      // Screen y points down, so the angle grows clockwise.
      let degrees =
        ((Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)) * 180) / Math.PI;

      if (snap.current) {
        degrees = Math.round(degrees / SNAP_DEGREES) * SNAP_DEGREES;
      }

      return rotationScaling(centre, degrees, 1);
    }

    const fromDistance = Math.hypot(a.x, a.y);

    // Never down to nothing, which no later resize could undo.
    return rotationScaling(
      centre,
      0,
      fromDistance > 0
        ? Math.max(Math.hypot(b.x, b.y) / fromDistance, MIN_SCALE)
        : 1,
    );
  };

  useFeatureDrag({
    layers: HIT_LAYERS,
    enabled: true,
    // The transform owns the pointer: its own handle.
    owned: true,
    onStart: (_, from) => {
      start.current = map ? map.project([from.lon, from.lat]) : null;
    },
    onMove: (_, at, event) => {
      snap.current = event.shiftKey;

      setTransform(transformTo(at) ?? null);
    },
    onDrop: (_, at) => {
      const done = transformTo(at);

      setTransform(null);

      start.current = null;

      if (!done) {
        return;
      }

      dispatch(dataViewerTransform({ indexes: [index], transform: done }));

      dispatch(drawingMeasure({}));

      trackMatomo(['trackEvent', 'DataViewer', op, feature.geometry.type]);
    },
    onCancel: () => {
      setTransform(null);

      start.current = null;
    },
  });

  // The cursor says what a drag of it does.
  useEffect(() => {
    if (!map) {
      return;
    }

    const canvas = map.getCanvas();

    const enter = () => {
      canvas.style.cursor = CURSORS[op];
    };

    const leave = () => {
      canvas.style.cursor = '';
    };

    for (const layer of HIT_LAYERS) {
      map.on('mouseenter', layer, enter);

      map.on('mouseleave', layer, leave);
    }

    return () => {
      for (const layer of HIT_LAYERS) {
        map.off('mouseenter', layer, enter);

        map.off('mouseleave', layer, leave);
      }

      canvas.style.cursor = '';
    };
  }, [map, op]);

  const data = useMemo(
    (): Feature => ({
      ...(transform ? transformFeature(feature, transform) : feature),
      properties: { id: 'mover' },
    }),
    [feature, transform],
  );

  const dragging = transform !== null;

  return (
    <Source id={SOURCE} type="geojson" data={data}>
      <Layer
        id={`${SOURCE}/hit-fill`}
        type="fill"
        beforeId={SLOTS.points}
        filter={['==', ['geometry-type'], 'Polygon']}
        paint={{
          'fill-color': SELECTION_COLOR,
          'fill-opacity': dragging ? 0.1 : 0,
        }}
      />

      <Layer
        id={`${SOURCE}/hit-line`}
        type="line"
        beforeId={SLOTS.points}
        filter={['!=', ['geometry-type'], 'Point']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-color': SELECTION_COLOR,
          'line-width': weight + HIT_WIDTH,
          'line-opacity': 0,
        }}
      />

      {/* The outcome while dragged, dashed as Leaflet's. */}
      <Layer
        id={`${SOURCE}/outline`}
        type="line"
        beforeId={SLOTS.points}
        filter={['!=', ['geometry-type'], 'Point']}
        paint={{
          'line-color': SELECTION_COLOR,
          'line-width': weight,
          'line-opacity': dragging ? 1 : 0,
          'line-dasharray': [6 / weight, 6 / weight],
        }}
      />

      <Layer
        id={`${SOURCE}/hit-point`}
        type="circle"
        beforeId={SLOTS.points}
        filter={['==', ['geometry-type'], 'Point']}
        paint={{
          'circle-radius': 16,
          'circle-pitch-scale': 'viewport',
          'circle-color': SELECTION_COLOR,
          'circle-opacity': dragging ? 0.3 : 0,
        }}
      />
    </Source>
  );
}
