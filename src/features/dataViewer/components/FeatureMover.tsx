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
import { type ReactElement, useEffect, useState } from 'react';
import { Polygon, Polyline, useMap } from 'react-leaflet';
import { useDispatch } from 'react-redux';
import { dataViewerTranslate } from '../model/actions.js';
import { mercatorOffset } from '../translateFeature.js';
import { editableParts } from '../vertexEditing.js';

// Wider than the stroke, as the hit outlines are.
const HIT_WIDTH = 8;

type Props = {
  index: number;
  feature: Feature;
  weight: number;
};

/**
 * While moving is armed, an invisible copy of the feature over everything
 * else, dragged by Leaflet's `Draggable` (which keeps the map from panning)
 * and shown while dragged.
 */
export function FeatureMover({ index, feature, weight }: Props): ReactElement {
  const map = useMap();

  const dispatch = useDispatch();

  // Set once on the map, when its SVG element exists.
  const [layer, setLayer] = useState<LPolyline>();

  const type = feature.geometry.type;

  useEffect(() => {
    // Draggable only reads and writes its style and listeners.
    const element = layer?.getElement() as HTMLElement | undefined;

    if (!layer || !element) {
      return;
    }

    const draggable = new Draggable(element);

    draggable
      .on('dragstart', () => {
        layer.setStyle({ opacity: 1, fillOpacity: 0.1, weight });
      })
      .on('dragend', () => {
        const shift = DomUtil.getPosition(element);

        DomUtil.setPosition(element, new Point(0, 0));

        layer.setStyle({
          opacity: 0,
          fillOpacity: 0,
          weight: weight + HIT_WIDTH,
        });

        const from = map.getCenter();

        const to = map.containerPointToLatLng(
          map.latLngToContainerPoint(from).add(shift),
        );

        dispatch(
          dataViewerTranslate({
            indexes: [index],
            offset: mercatorOffset([from.lng, from.lat], [to.lng, to.lat]),
          }),
        );

        dispatch(drawingMeasure({}));

        trackMatomo(['trackEvent', 'DataViewer', 'move', type]);
      })
      .enable();

    return () => {
      draggable.disable();
    };
  }, [layer, map, dispatch, index, type, weight]);

  const positions = (editableParts(feature.geometry) ?? []).map((part) =>
    part.map(([lon, lat]): [number, number] => [lat!, lon!]),
  );

  const props = {
    eventHandlers: {
      add: (e: LeafletEvent) => setLayer(e.target as LPolyline),
    },
    // The mode's own handles' pane, live while other features are not.
    pane: 'fm-active-overlay',
    positions,
    // In `pathOptions`, which react-leaflet updates; a top-level `weight` is read once.
    pathOptions: {
      weight: weight + HIT_WIDTH,
      opacity: 0,
      fillOpacity: 0,
      color: SELECTION_COLOR,
      fillColor: SELECTION_COLOR,
      dashArray: '6 6',
      className: 'fm-move-handle',
    },
    bubblingMouseEvents: false,
  };

  return type === 'Polygon' || type === 'MultiPolygon' ? (
    <Polygon {...props} />
  ) : (
    <Polyline {...props} />
  );
}
