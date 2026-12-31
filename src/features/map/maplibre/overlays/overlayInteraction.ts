import { nearLon, positionsEqual } from '@shared/geoutils.js';
import { nearestOnSegments } from '@shared/nearestOnSegments.js';
import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import type { Feature, Geometry, Position } from 'geojson';
import type {
  MapGeoJSONFeature,
  MapLayerMouseEvent,
  PointLike,
  Map as RawMap,
  SourceSpecification,
} from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { isClickThrough } from '../../clickThrough.js';
import type { MapFeature, Point, SnapLines } from '../../mapController.js';
import { isMapDragging } from './dragState.js';

/** How near a line or an outline a place snaps to it, and to its vertex. */
const OUTLINE_REACH_PX = 8;

/** A finger's is that of the vertices' own handles. */
const VERTEX_REACH_PX =
  (window.matchMedia?.('(hover: hover)').matches ?? true) ? 10 : 16;

const lineReach = (width: number) => Math.max(OUTLINE_REACH_PX, width / 2 + 4);

/** The overlay layers that take clicks now. */
const interactiveLayers = new Set<string>();

/** The overlay layers hovered or clicked now, of every overlay. */
const pointerLayers = new Set<string>();

/** Those of them that drawn points snap to. */
const snapLayers = new Set<string>();

type LinesOf = (id: string) => Position[][] | undefined;

/** By source, its features' lines as stored, where it draws them otherwise. */
const storedLines = new Map<string, LinesOf>();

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
    feature.layer.type === 'line' ? Number.POSITIVE_INFINITY : lineReach(width),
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
 * vertex near it; no place along them farther than `reach` pixels.
 */
export function placeOnLine(
  map: Pick<RawMap, 'getSource' | 'project' | 'unproject'>,
  { source }: Pick<MapGeoJSONFeature, 'source'>,
  id: string,
  point: Point,
  reach: number,
): LatLon | undefined {
  return spotOnLine(map, source, id, point, reach)?.at;
}

/** Its lines, or its areas' outlines. */
export const linesOfGeometry = (geometry: Geometry | null): Position[][] =>
  geometry?.type === 'LineString'
    ? [geometry.coordinates]
    : geometry?.type === 'MultiLineString' || geometry?.type === 'Polygon'
      ? geometry.coordinates
      : geometry?.type === 'MultiPolygon'
        ? geometry.coordinates.flat()
        : [];

type Spot = {
  at: LatLon;
  /** From the point, in pixels. */
  distance: number;
  /** A vertex or a marker, rather than a place along a line. */
  exact: boolean;
};

/** A vertex or a marker goes before a place along a line, else the nearer. */
const isBetter = (spot: Spot, best: Spot | undefined) =>
  !best ||
  (spot.exact === best.exact ? spot.distance < best.distance : spot.exact);

function spotOnLine(
  map: Pick<RawMap, 'getSource' | 'project' | 'unproject'>,
  source: string,
  id: string,
  point: Point,
  reach: number,
): Spot | undefined {
  const stored = storedLines.get(source)?.(id);

  const lines = stored?.length
    ? stored
    : [...sourceFeatures(map, source, id)].flatMap(({ geometry }) =>
        linesOfGeometry(geometry),
      );

  return spotOnLines(map, lines, point, reach, endsOf(lines));
}

const endsOf = (lines: Position[][]): Position[] =>
  lines.flatMap((line) => {
    const start = line[0];

    const end = line.at(-1);

    // Not a ring's, where it closes.
    return !start || !end || positionsEqual(start, end) ? [] : [start, end];
  });

function spotOnLines(
  map: Pick<RawMap, 'project' | 'unproject'>,
  lines: Position[][],
  point: Point,
  reach: number,
  /** Vertices that go before the others near, as a dense line's ends. */
  preferred: Position[] = [],
): Spot | undefined {
  const { lat, lng } = map.unproject([point.x, point.y]);

  const distance = ([lon, lat]: Position) =>
    pixelsFrom(map, point, { lat: lat!, lon: nearLon(lon!, lng) });

  const nearest = (vertices: Position[]) =>
    vertices
      .filter((position) => distance(position) <= VERTEX_REACH_PX)
      .toSorted((a, b) => distance(a) - distance(b))[0];

  const spot = nearestOnSegments(lines, { lat, lon: lng });

  // A vertex reaches farther, past a line's end or off a corner.
  const vertex =
    nearest(preferred) ??
    nearest([
      // A single vertex has no segment.
      ...lines.filter((line) => line.length === 1).flat(),
      ...(spot
        ? lines[spot.segmentIndex]!.slice(
            spot.pointIndex - 1,
            spot.pointIndex + 1,
          )
        : []),
    ]);

  const place =
    vertex ??
    (spot && distance(spot.insert) <= reach ? spot.insert : undefined);

  return (
    place && {
      at: { lat: place[1]!, lon: place[0]! },
      distance: distance(place),
      exact: Boolean(vertex),
    }
  );
}

function pixelsFrom(
  map: Pick<RawMap, 'project'>,
  point: Point,
  { lat, lon }: LatLon,
): number {
  const { x, y } = map.project([lon, lat]);

  return Math.hypot(x - point.x, y - point.y);
}

/**
 * Where a point put here lands on what the map shows: on a marker's place or a
 * vertex near it, else on a line or an outline. `skip` leaves features out, `own`
 * adds lines. On the world copy of the point.
 */
export function snapAt(
  map: RawMap,
  point: Point,
  skip: (feature: MapFeature) => boolean,
  own?: SnapLines,
  layers: Iterable<string> = snapLayers,
): LatLon | undefined {
  const { x, y } = point;

  const r = VERTEX_REACH_PX;

  const { lng } = map.unproject([x, y]);

  const seen = new Set<string>();

  let best = own && spotOnLines(map, own.lines, point, lineReach(own.width));

  for (const feature of featuresAt(
    map,
    [
      [x - r, y - r],
      [x + r, y + r],
    ],
    layers,
  )) {
    const id = featureIdOf(feature);

    const { source, geometry } = feature;

    const isPoint = geometry.type === 'Point';

    // A marker's hits differ where several share the id.
    const key = `${source}\n${id}${isPoint ? `\n${geometry.coordinates}` : ''}`;

    if (id === null || seen.has(key) || skip({ source, id })) {
      continue;
    }

    seen.add(key);

    const spot = isPoint
      ? markerSpot(map, feature, id, point, lng)
      : spotOnLine(
          map,
          source,
          id,
          point,
          lineReach(Number(feature.properties['width']) || 0),
        );

    if (spot && isBetter(spot, best)) {
      best = spot;
    }
  }

  return best && { lat: best.at.lat, lon: nearLon(best.at.lon, lng) };
}

function markerSpot(
  map: RawMap,
  feature: MapGeoJSONFeature,
  id: string,
  point: Point,
  lng: number,
): Spot | undefined {
  const at = positionOf(map, feature, id);

  if (!at) {
    return undefined;
  }

  // Its pin's head may be under the point, well off its place.
  const distance = pixelsFrom(map, point, { ...at, lon: nearLon(at.lon, lng) });

  return distance <= VERTEX_REACH_PX
    ? { at, distance, exact: true }
    : undefined;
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
 * The same, else the one hovered here while a tool takes the clicks; but the line
 * or outline near over an area or nothing, as a point past a line's end is off it.
 */
export const pointerFeatureAt = (
  map: RawMap,
  point: Point,
): MapFeature | undefined => {
  const direct =
    interactiveFeatureAt(map, point) ?? mapFeatureAt(map, point, pointerLayers);

  // Only an area away from its outline has no place.
  return direct?.at ? direct : (lineNearAt(map, point) ?? direct);
};

/** The line or area whose vertex, line or outline is nearest, if near enough. */
export function lineNearAt(
  map: RawMap,
  point: Point,
  layers: ReadonlySet<string> = pointerLayers,
): MapFeature | undefined {
  const { x, y } = point;

  const r = VERTEX_REACH_PX;

  const near = uncoveredAt(
    map,
    [
      [x - r, y - r],
      [x + r, y + r],
    ],
    layers,
  );

  const seen = new Set<string>();

  let best: (Spot & { source: string; id: string }) | undefined;

  for (const feature of near) {
    const id = featureIdOf(feature);

    const { source } = feature;

    const key = `${source}\n${id}`;

    if (id === null || feature.geometry.type === 'Point' || seen.has(key)) {
      continue;
    }

    seen.add(key);

    const spot = spotOnLine(
      map,
      source,
      id,
      point,
      lineReach(Number(feature.properties['width']) || 0),
    );

    if (spot && isBetter(spot, best)) {
      best = { ...spot, source, id };
    }
  }

  return (
    best && { source: best.source, id: best.id, at: best.at, onLine: true }
  );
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
  /** Points being drawn or dragged snap to it. */
  snapTarget?: boolean;
  /** A feature's lines as stored, where the source has points added to them. */
  linesOf?: LinesOf | undefined;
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
  snapTarget = false,
  linesOf,
  onClick,
  onHover,
  onPointerMove,
}: Options): void {
  const map = useMap().current?.getMap();

  const layersKey = layers.join('\n');

  useEffect(() => {
    if (!linesOf) {
      return;
    }

    storedLines.set(source, linesOf);

    return () => {
      storedLines.delete(source);
    };
  }, [source, linesOf]);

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

      if (snapTarget) {
        snapLayers.add(id);
      }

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

        snapLayers.delete(id);
      }

      map.off('mousemove', ids, onMove);

      map.off('mouseleave', ids, onLeave);

      map.off('click', ids, onLayerClick);

      onLeave();
    };
  }, [map, hoverable, clickable, snapTarget, layersKey, source]);
}
