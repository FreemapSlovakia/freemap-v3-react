import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { Feature } from 'geojson';
import {
  DomUtil,
  Draggable,
  type LeafletEvent,
  type Polyline as LPolyline,
  Point,
} from 'leaflet';
import { type ReactElement, useEffect, useRef, useState } from 'react';
import { Polygon, Polyline, useMap } from 'react-leaflet';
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
import { editableParts } from '../vertexEditing.js';

// Wider than the stroke, as the hit outlines are.
const HIT_WIDTH = 8;

// Shift-dragging a turn snaps to this many degrees.
const SNAP_DEGREES = 15;

const MIN_SCALE = 0.05;

const partsOf = (feature: Feature) =>
  (editableParts(feature.geometry) ?? []).map((part) =>
    part.map(([lon, lat]): [number, number] => [lat!, lon!]),
  );

type Props = {
  index: number;
  feature: Feature;
  weight: number;
  op: TransformOp;
};

/**
 * While transforming is armed, an invisible copy of the feature over the rest,
 * dragged by Leaflet's `Draggable` (which keeps the map from panning) to move,
 * turn or resize it about its centre, as `op` says.
 */
export function FeatureMover({
  index,
  feature,
  weight,
  op,
}: Props): ReactElement {
  const map = useMap();

  const dispatch = useDispatch();

  // Set once on the map, when its SVG element exists.
  const [layer, setLayer] = useState<LPolyline>();

  const type = feature.geometry.type;

  // Read by the handlers, so a new feature object doesn't rebuild the
  // Draggable — whose `disable()` mid-drag would commit the drag half done.
  const featureRef = useRef(feature);

  useEffect(() => {
    featureRef.current = feature;
  }, [feature]);

  useEffect(() => {
    // Draggable only reads and writes its style and listeners.
    const element = layer?.getElement() as HTMLElement | undefined;

    if (!layer || !element) {
      return;
    }

    // Where the drag started, in container pixels, and the last shift from
    // there Draggable reported, with whether Shift was down.
    let start = new Point(0, 0);

    let shift = new Point(0, 0);

    let snap = false;

    const onDown = (e: PointerEvent) => {
      start = map.mouseEventToContainerPoint(e);
    };

    element.addEventListener('pointerdown', onDown);

    const transformAt = (): Affine | undefined => {
      const end = start.add(shift);

      if (op === 'move') {
        const from = map.containerPointToLatLng(start);

        const to = map.containerPointToLatLng(end);

        return translation([from.lng, from.lat], [to.lng, to.lat]);
      }

      const centre = featureCentre(featureRef.current);

      if (!centre) {
        return undefined;
      }

      const c = map.latLngToContainerPoint([centre[1]!, centre[0]!]);

      const a = start.subtract(c);

      const b = end.subtract(c);

      if (op === 'rotate') {
        // Screen y points down, so the angle grows clockwise.
        let degrees =
          ((Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)) * 180) / Math.PI;

        if (snap) {
          degrees = Math.round(degrees / SNAP_DEGREES) * SNAP_DEGREES;
        }

        return rotationScaling(centre, degrees, 1);
      }

      const from = a.distanceTo(new Point(0, 0));

      // Never down to nothing, which no later resize could undo.
      return rotationScaling(
        centre,
        0,
        from > 0
          ? Math.max(b.distanceTo(new Point(0, 0)) / from, MIN_SCALE)
          : 1,
      );
    };

    const shiftKey = (e: LeafletEvent) =>
      Boolean((e as { originalEvent?: MouseEvent }).originalEvent?.shiftKey);

    const draggable = new Draggable(element);

    draggable
      .on('dragstart', () => {
        layer.setStyle({ opacity: 1, fillOpacity: 0.1, weight });
      })
      .on('drag', (e) => {
        shift = DomUtil.getPosition(element);

        snap = shiftKey(e);

        if (op === 'move') {
          return;
        }

        // Draws the turn or resize in place of Draggable's shift.
        DomUtil.setPosition(element, new Point(0, 0));

        const transform = transformAt();

        if (transform) {
          layer.setLatLngs(
            partsOf(transformFeature(featureRef.current, transform)),
          );
        }
      })
      .on('dragend', () => {
        DomUtil.setPosition(element, new Point(0, 0));

        const feature = featureRef.current;

        const transform = transformAt();

        layer.setLatLngs(partsOf(feature)).setStyle({
          opacity: 0,
          fillOpacity: 0,
          weight: weight + HIT_WIDTH,
        });

        if (!transform) {
          return;
        }

        dispatch(dataViewerTransform({ indexes: [index], transform }));

        dispatch(drawingMeasure({}));

        trackMatomo(['trackEvent', 'DataViewer', op, feature.geometry.type]);
      })
      .enable();

    return () => {
      element.removeEventListener('pointerdown', onDown);

      draggable.disable();
    };
  }, [layer, map, dispatch, index, op, weight]);

  const props = {
    eventHandlers: {
      add: (e: LeafletEvent) => setLayer(e.target as LPolyline),
    },
    // The mode's own pane, live while other features are not.
    pane: 'fm-active-overlay',
    positions: partsOf(feature),
    // In `pathOptions`, which react-leaflet updates; a top-level `weight` is read once.
    pathOptions: {
      weight: weight + HIT_WIDTH,
      opacity: 0,
      fillOpacity: 0,
      color: SELECTION_COLOR,
      fillColor: SELECTION_COLOR,
      dashArray: '6 6',
      // Leaflet reads it once, so the layer is keyed by `op`.
      className: `fm-transform-${op}`,
    },
    bubblingMouseEvents: false,
  };

  return type === 'Polygon' || type === 'MultiPolygon' ? (
    <Polygon key={op} {...props} />
  ) : (
    <Polyline key={op} {...props} />
  );
}
