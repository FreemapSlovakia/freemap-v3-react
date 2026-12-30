import { nearLon } from '@shared/geoutils.js';
import { nearestOnSegments } from '@shared/nearestOnSegments.js';
import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import type { Feature, Position } from 'geojson';
import type {
  MapGeoJSONFeature,
  MapLayerMouseEvent,
  PointLike,
  Map as RawMap,
  SourceSpecification,
} from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { isClickThrough } from '../../clickThrough.js';
import type { MapFeature, Point } from '../../mapController.js';
import { isMapDragging } from './dragState.js';

/** How near an area's outline the context menu is on it, and a line's vertex. */
const OUTLINE_REACH_PX = 8;

const VERTEX_REACH_PX = 10;

/** The overlay layers that take clicks now. */
const interactiveLayers = new Set<string>();

/** The overlay layers hovered or clicked now, of every overlay. */
const pointerLayers = new Set<string>();

/**
 * What these layers draw under the point, topmost first. Those not on the map
 * are left out, as MapLibre answers a query naming one with an error.
 */
export function featuresAt(
  map: RawMap,
  point: PointLike | [PointLike, PointLike],
  among: Iterable<string>,
): MapGeoJSONFeature[] {
  const layers = [...among].filter((id) => map.getLayer(id));

  return layers.length ? map.queryRenderedFeatures(point, { layers }) : [];
}

/**
 * The one the pointer is for: the topmost, but an area's fill only where
 * nothing else is, or a line inside an area above it couldn't be picked.
 */
export const pickTop = <T extends { layer: { type: string } }>(
  features: readonly T[],
): T | undefined =>
  features.find(({ layer }) => layer.type !== 'fill') ?? features[0];

/**
 * Whether a click here lands on a feature that takes it, which a click on the
 * map itself (deselecting, a tool's point) must then leave alone: MapLibre fires
 * both.
 */
export function hitsInteractiveOverlay(map: RawMap, point: PointLike): boolean {
  return uncoveredAt(map, point, interactiveLayers).length > 0;
}

const mapFeatureAt = (
  map: RawMap,
  point: Point,
  among: ReadonlySet<string>,
): MapFeature | undefined =>
  mapFeatureOf(
    map,
    pickTop(uncoveredAt(map, [point.x, point.y], among)),
    point,
  );

function mapFeatureOf(
  map: RawMap,
  feature: MapGeoJSONFeature | undefined,
  point: Point,
): MapFeature | undefined {
  const id = featureIdOf(feature);

  if (!feature || id === null) {
    return undefined;
  }

  if (feature.geometry.type === 'Point') {
    const at = positionOf(map, feature, id);

    return { source: feature.source, id, ...(at && { at }) };
  }

  const width = Number(feature.properties['width']) || 0;

  const at = placeOnLine(
    map,
    feature,
    id,
    point,
    // A line was hit; an area may have been far from its outline.
    feature.layer.type === 'line'
      ? Number.POSITIVE_INFINITY
      : Math.max(OUTLINE_REACH_PX, width / 2 + 4),
  );

  return { source: feature.source, id, ...(at && { at, onLine: true }) };
}

/** The features of a GeoJSON source as given, not as rounded for its tiles. */
function* sourceFeatures(
  map: Pick<RawMap, 'getSource'>,
  source: string,
  id: string,
): Generator<Feature> {
  const spec = map.getSource(source)?.serialize() as
    | SourceSpecification
    | undefined;

  const data = spec?.type === 'geojson' ? spec.data : undefined;

  if (typeof data === 'object' && data.type === 'FeatureCollection') {
    for (const feature of data.features) {
      if (feature.properties?.['id'] === id) {
        yield feature;
      }
    }
  }
}

/**
 * The place nearest the point on the lines or outlines with the `id`, or their
 * vertex near it; none farther than `reach` pixels.
 */
export function placeOnLine(
  map: Pick<RawMap, 'getSource' | 'project' | 'unproject'>,
  { source }: Pick<MapGeoJSONFeature, 'source'>,
  id: string,
  point: Point,
  reach: number,
): LatLon | undefined {
  const lines = [...sourceFeatures(map, source, id)].flatMap(({ geometry }) =>
    geometry?.type === 'LineString'
      ? [geometry.coordinates]
      : geometry?.type === 'MultiLineString' || geometry?.type === 'Polygon'
        ? geometry.coordinates
        : geometry?.type === 'MultiPolygon'
          ? geometry.coordinates.flat()
          : [],
  );

  const { lat, lng } = map.unproject([point.x, point.y]);

  const spot = nearestOnSegments(lines, { lat, lon: lng });

  if (!spot) {
    return undefined;
  }

  const distance = ([lon, lat]: Position) => {
    const { x, y } = map.project([nearLon(lon!, lng), lat!]);

    return Math.hypot(x - point.x, y - point.y);
  };

  if (distance(spot.insert) > reach) {
    return undefined;
  }

  const [vertex] = lines[spot.segmentIndex]!.slice(
    spot.pointIndex - 1,
    spot.pointIndex + 1,
  )
    .filter((position) => distance(position) <= VERTEX_REACH_PX)
    .toSorted((a, b) => distance(a) - distance(b));

  const [lon, y] = vertex ?? spot.insert;

  return { lat: y!, lon: lon! };
}

/**
 * Where a point feature stands, from its source's data: the rendered geometry
 * is rounded to the tile's grid, metres off when zoomed out. The nearest to
 * that of the points with the `id`, which markers of one feature share.
 */
export function positionOf(
  map: Pick<RawMap, 'getSource'>,
  { source, geometry }: Pick<MapGeoJSONFeature, 'source' | 'geometry'>,
  id: string,
): LatLon | undefined {
  if (geometry.type !== 'Point') {
    return undefined;
  }

  const [x, y] = geometry.coordinates as [number, number];

  let best: LatLon | undefined;

  let bestDistance = Number.POSITIVE_INFINITY;

  for (const { geometry } of sourceFeatures(map, source, id)) {
    if (geometry?.type === 'Point') {
      const [lon, lat] = geometry.coordinates as [number, number];

      const distance = Math.hypot(nearLon(lon, x) - x, lat - y);

      if (distance < bestDistance) {
        bestDistance = distance;

        best = { lat, lon };
      }
    }
  }

  return best;
}

/** The feature a click here would go to, if any. */
export const interactiveFeatureAt = (
  map: RawMap,
  point: Point,
): MapFeature | undefined => mapFeatureAt(map, point, interactiveLayers);

/**
 * The same, else the one hovered here while a tool takes the clicks, else the
 * area whose outline is near: its fill ends where the outline does.
 */
export const pointerFeatureAt = (
  map: RawMap,
  point: Point,
): MapFeature | undefined =>
  interactiveFeatureAt(map, point) ??
  mapFeatureAt(map, point, pointerLayers) ??
  outlinedAt(map, point);

function outlinedAt(map: RawMap, point: Point): MapFeature | undefined {
  const { x, y } = point;

  const r = OUTLINE_REACH_PX;

  const near = uncoveredAt(
    map,
    [
      [x - r, y - r],
      [x + r, y + r],
    ],
    pointerLayers,
  );

  for (const feature of near) {
    const found =
      feature.layer.type === 'fill'
        ? mapFeatureOf(map, feature, point)
        : undefined;

    if (found?.at) {
      return found;
    }
  }

  return undefined;
}

/** The layers whose features a click on the map itself opens: the photos. */
const mapClickLayers = new Set<string>();

/** `featuresAt`, but none where a map click layer's feature is on top. */
export function uncoveredAt(
  map: RawMap,
  point: PointLike | [PointLike, PointLike],
  among: ReadonlySet<string>,
): MapGeoJSONFeature[] {
  const features = featuresAt(map, point, among.union(mapClickLayers));

  const isMapClicks = ({ layer }: MapGeoJSONFeature) =>
    mapClickLayers.has(layer.id);

  return features[0] && isMapClicks(features[0])
    ? []
    : features.filter((feature) => !isMapClicks(feature));
}

/** Leaves clicks on this layer to the map while `enabled`, where it is on top. */
export function useMapClickLayer(id: string, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    mapClickLayers.add(id);

    return () => {
      mapClickLayers.delete(id);
    };
  }, [id, enabled]);
}

type Options = {
  /** Layers of one source whose features carry an `id` (its `promoteId`). */
  layers: string[];
  source: string;
  /** The `hover` feature state kept, for what shows only then. */
  hoverable: boolean;
  /** Its click taken, which a map-click tool takes otherwise. */
  clickable: boolean;
  /** With the click, for its modifier keys, and where it landed. */
  onClick?: ((id: string, event: MouseEvent, at: LatLng) => void) | undefined;
  /** Told the hovered feature's `id`, or null as the pointer leaves it. */
  onHover?: (id: string | null) => void;
  /** Told every move over the layers, with the feature under it, if any. */
  onPointerMove?: (id: string | null, at: LatLng) => void;
};

export type LatLng = { lat: number; lng: number };

const featureIdOf = (feature: MapGeoJSONFeature | undefined) => {
  const id = feature?.properties?.['id'];

  return typeof id === 'string' ? id : null;
};

/**
 * A pointer over a feature, its click handed on by the feature's `id`, and
 * its `hover` feature state for what shows only then.
 */
export function useOverlayInteraction({
  layers,
  source,
  hoverable,
  clickable,
  onClick,
  onHover,
  onPointerMove,
}: Options): void {
  const map = useMap().current?.getMap();

  const layersKey = layers.join('\n');

  // Read at the click, so a new handler doesn't rebind the layers and drop
  // the hover the pointer still rests on.
  const handlersRef = useRef({ onClick, onHover, onPointerMove });

  useEffect(() => {
    handlersRef.current = { onClick, onHover, onPointerMove };
  });

  useEffect(() => {
    if (!map || !(hoverable || clickable)) {
      return;
    }

    const ids = layersKey.split('\n');

    let hovered: string | number | undefined;

    const setHovered = (id: string | number | undefined) => {
      if (hovered !== undefined && map.getSource(source)) {
        map.setFeatureState({ source, id: hovered }, { hover: false });
      }

      hovered = id;

      if (id !== undefined && map.getSource(source)) {
        map.setFeatureState({ source, id }, { hover: true });
      }

      handlersRef.current.onHover?.(id === undefined ? null : String(id));
    };

    // MapLibre fires each overlay's listener where layers overlap; only the
    // topmost counts. A click passes a hover-only overlay over a clickable one.
    const topFeature = (e: MapLayerMouseEvent, among: Set<string>) => {
      const top = pickTop(uncoveredAt(map, e.point, among))?.layer.id;

      return e.features?.find((feature) => feature.layer.id === top);
    };

    const onMove = (e: MapLayerMouseEvent) => {
      const feature = isMapDragging()
        ? undefined
        : topFeature(e, pointerLayers);

      if (feature?.id !== hovered) {
        setHovered(feature?.id);
      }

      handlersRef.current.onPointerMove?.(featureIdOf(feature), e.lngLat);

      // The hand only where the click is the feature's, not a tool's; left to
      // the overlay on top where another lies over this one.
      if (clickable && feature) {
        showHand(e.originalEvent);
      }
    };

    const showHand = (event: MouseEvent | KeyboardEvent) => {
      map.getCanvas().style.cursor = isClickThrough(event) ? '' : 'pointer';
    };

    // Ctrl or Cmd going down or up under a resting pointer.
    const onKey = (e: KeyboardEvent) => {
      if (clickable && hovered !== undefined) {
        showHand(e);
      }
    };

    const onLeave = (e?: MapLayerMouseEvent) => {
      setHovered(undefined);

      if (e) {
        handlersRef.current.onPointerMove?.(null, e.lngLat);
      }

      if (clickable) {
        map.getCanvas().style.cursor = '';
      }
    };

    // Hovered by the tap too, so a touch screen shows its label.
    const onLayerClick = (e: MapLayerMouseEvent) => {
      if (isClickThrough(e.originalEvent)) {
        return;
      }

      const feature = topFeature(
        e,
        clickable ? interactiveLayers : pointerLayers,
      );

      if (!feature) {
        return;
      }

      setHovered(feature.id);

      const id = featureIdOf(feature);

      if (clickable && id !== null) {
        handlersRef.current.onClick?.(id, e.originalEvent, e.lngLat);
      }
    };

    for (const id of ids) {
      pointerLayers.add(id);

      if (clickable) {
        interactiveLayers.add(id);
      }
    }

    map.on('mousemove', ids, onMove);

    map.on('mouseleave', ids, onLeave);

    map.on('click', ids, onLayerClick);

    window.addEventListener('keydown', onKey);

    window.addEventListener('keyup', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);

      window.removeEventListener('keyup', onKey);

      for (const id of ids) {
        interactiveLayers.delete(id);

        pointerLayers.delete(id);
      }

      map.off('mousemove', ids, onMove);

      map.off('mouseleave', ids, onLeave);

      map.off('click', ids, onLayerClick);

      onLeave();
    };
  }, [map, hoverable, clickable, layersKey, source]);
}
