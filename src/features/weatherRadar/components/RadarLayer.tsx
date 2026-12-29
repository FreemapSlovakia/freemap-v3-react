import { protocolTiles } from '@features/map/maplibre/protocolTiles.js';
import { onTileOutcome } from '@features/map/maplibre/tileOutcomes.js';
import { globeMinZoomSlack } from '@features/map/maplibre/zoom.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDevicePixelRatio } from '@shared/hooks/useDevicePixelRatio.js';
import { useMap } from '@vis.gl/react-maplibre';
import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  type FeedInfo,
  feedOf,
  type RadarFeed,
  type RadarFrame,
  radarTileUrl,
} from '../api.js';
import { useRadarPlayback } from '../hooks/useRadarPlayback.js';
import { weatherRadarRefresh } from '../model/actions.js';
import {
  radarAllowedSelector,
  radarFramesSelector,
  radarIndexSelector,
} from '../model/selectors.js';
import { setRadarPool } from '../radarPool.js';

/** Floor between two frame-list re-reads provoked by the list being behind. */
const REFRESH_THROTTLE_MS = 5_000;

/** What of a feed is baked into its frames' tile URLs. */
const buildOf = (feed?: FeedInfo) =>
  feed && `${feed.format}/${feed.minZoom}-${feed.maxZoom}`;

// Not `fm-`: those are overlays, which a rebuilt style keeps (`keepOverlays`).
const SOURCE_PREFIX = 'radar-frame/';

let lastBuild = 0;

type Entry = {
  /**
   * Its source's, new per build: a source re-added under the same spec would
   * be kept loaded by the style diff, its tiles never fetched to settle it.
   */
  id: string;
  frame: RadarFrame;
  tiles: string[];
  minZoom: number;
  maxZoom: number;
  /** Its tiles answered, and failed. */
  ok: number;
  failed: number;
  /** Painted; one whose tiles all failed stays open to its next ones. */
  settled: boolean;
  unsubscribe: () => void;
};

/**
 * The frames built, each a source of its own drawn among the maps
 * (`drawnLayers`, through `radarPool`), the one shown at the layer's opacity
 * and the rest at none. The pool's rules are in `doc/weather-radar.md`.
 */
export function RadarLayer(): null {
  const map = useMap().current?.getMap();

  const dispatch = useDispatch();

  const frames = useAppSelector(radarFramesSelector);

  const index = useAppSelector(radarIndexSelector);

  const playing = useAppSelector((state) => state.weatherRadar.playing);

  const { from, to } = useAppSelector(radarAllowedSelector);

  const feeds = useAppSelector((state) => state.weatherRadar.feeds);

  const zoom = useAppSelector((state) => state.map.zoom);

  const entriesRef = useRef(new Map<number, Entry>());

  /** The frame drawn at full opacity. */
  const shownRef = useRef<number>(undefined);

  /** The frame asked for last — a load resolving after a newer ask is stale. */
  const wantedRef = useRef<number>(undefined);

  const [resolved, setResolved] = useState<ReadonlySet<number>>(
    () => new Set(),
  );

  const frame = frames[index];

  useRadarPlayback(frame !== undefined && resolved.has(frame.time));

  const publish = (quietly = false) =>
    setRadarPool(
      [...entriesRef.current.entries()].map(([frameTime, entry]) => ({
        id: entry.id,
        tiles: entry.tiles,
        minZoom: entry.minZoom,
        maxZoom: entry.maxZoom,
        shown: frameTime === shownRef.current,
      })),
      quietly,
    );

  const markResolved = (frameTime: number, done: boolean) =>
    setResolved((prev) => {
      if (prev.has(frameTime) === done) {
        return prev;
      }

      const next = new Set(prev);

      if (done) {
        next.add(frameTime);
      } else {
        next.delete(frameTime);
      }

      return next;
    });

  const reveal = (frameTime: number) => {
    if (
      wantedRef.current !== frameTime ||
      !entriesRef.current.get(frameTime)?.settled ||
      shownRef.current === frameTime
    ) {
      return;
    }

    const from =
      shownRef.current === undefined
        ? undefined
        : entriesRef.current.get(shownRef.current)?.id;

    const to = entriesRef.current.get(frameTime)?.id;

    shownRef.current = frameTime;

    // A step swaps two opacities on the map rather than rebuilding the whole
    // style; the pool learns it quietly, for the next rebuild to agree.
    if (map && from && to && map.getLayer(from) && map.getLayer(to)) {
      map.setPaintProperty(
        to,
        'raster-opacity',
        map.getPaintProperty(from, 'raster-opacity'),
      );

      map.setPaintProperty(from, 'raster-opacity', 0);

      publish(true);
    } else {
      publish();
    }
  };

  /** One whose every tile failed has gone from the server: not revealed. */
  const settle = (frameTime: number) => {
    const entry = entriesRef.current.get(frameTime);

    if (!entry || entry.settled) {
      return;
    }

    if (entry.ok === 0 && entry.failed > 0) {
      refreshFrames();

      // Asked again on the next tiles, which may arrive after an outage.
      entry.failed = 0;
    } else {
      entry.settled = true;

      reveal(frameTime);
    }

    markResolved(frameTime, true);
  };

  const lastRefreshRef = useRef(-Infinity);

  const refreshFrames = () => {
    const now = performance.now();

    if (now - lastRefreshRef.current >= REFRESH_THROTTLE_MS) {
      lastRefreshRef.current = now;

      dispatch(weatherRadarRefresh());
    }
  };

  const ensureEntry = (frame: RadarFrame) => {
    if (entriesRef.current.has(frame.time)) {
      return;
    }

    const feed = feeds[feedOf(frame)];

    if (!feed) {
      return;
    }

    const id = `${SOURCE_PREFIX}${++lastBuild}`;

    const entry: Entry = {
      id,
      frame,
      tiles: protocolTiles(
        // Only the forecast is versioned; see `radarTileUrl`.
        [
          radarTileUrl(
            frame,
            feed,
            frame.forecast ? feed.updatedAt : undefined,
          ),
        ],
        // The protocol sends the `Referer` the feeds identify us by.
        { tag: id },
      ),
      // TODO below its band the frame is not drawn; it could show the feed's
      // coarsest tiles scaled down.
      minZoom: feed.minZoom,
      maxZoom: feed.maxZoom,
      ok: 0,
      failed: 0,
      settled: false,
      unsubscribe: onTileOutcome(id, (ok) => {
        if (ok) {
          entry.ok++;
        } else {
          entry.failed++;
        }
      }),
    };

    entriesRef.current.set(frame.time, entry);

    publish();
  };

  const dropFrame = (frameTime: number) => {
    entriesRef.current.get(frameTime)?.unsubscribe();

    entriesRef.current.delete(frameTime);

    if (shownRef.current === frameTime) {
      shownRef.current = undefined;
    }

    markResolved(frameTime, false);
  };

  const dropFrames = (...keep: (number | undefined)[]) => {
    const dropped = [...entriesRef.current.keys()].filter(
      (frameTime) => !keep.includes(frameTime),
    );

    for (const frameTime of dropped) {
      dropFrame(frameTime);
    }

    // Not for nothing, as each publish has the map's layers worked out anew.
    if (dropped.length > 0) {
      publish();
    }
  };

  const handlers = {
    reveal,
    ensureEntry,
    dropFrame,
    dropFrames,
    refreshFrames,
    publish,
    settle,
  };

  // Effects and map listeners reach the current closures through this.
  const live = useRef(handlers);

  useEffect(() => {
    live.current = handlers;
  });

  const buildRef = useRef<Partial<Record<RadarFeed, string>>>({});

  const forecastCycleRef = useRef(feeds.forecast?.updatedAt);

  // What the pool has to unlearn when a new frame list lands, ahead of the
  // effect that shows a frame.
  useEffect(() => {
    const current = new Map(frames.map((f) => [f.time, f]));

    const republished = forecastCycleRef.current !== feeds.forecast?.updatedAt;

    forecastCycleRef.current = feeds.forecast?.updatedAt;

    const rebuilt = new Set<RadarFeed>();

    for (const feed of ['radar', 'forecast'] as const) {
      const built = buildOf(feeds[feed]);

      if (built && buildRef.current[feed] && buildRef.current[feed] !== built) {
        rebuilt.add(feed);
      }

      if (built) {
        buildRef.current[feed] = built;
      }
    }

    let dropped = false;

    for (const [frameTime, entry] of entriesRef.current) {
      const frame = current.get(frameTime);

      if (
        !frame ||
        rebuilt.has(feedOf(frame)) ||
        (entry.frame.forecast && !frame.forecast) ||
        (republished && entry.frame.forecast && frameTime !== shownRef.current)
      ) {
        live.current.dropFrame(frameTime);

        dropped = true;
      }
    }

    if (dropped) {
      live.current.publish();
    }
  }, [frames, feeds]);

  useEffect(() => {
    if (!frame) {
      return;
    }

    wantedRef.current = frame.time;

    live.current.ensureEntry(frame);

    live.current.reveal(frame.time);
  }, [frame]);

  const rasterSlack = globeMinZoomSlack(
    useAppSelector((state) => state.map.globe),
    useAppSelector((state) => state.map.pixelExact),
    useDevicePixelRatio(),
  );

  // Below its feed's band a frame draws nothing and so has nothing to wait for.
  useEffect(() => {
    const entry = frame && entriesRef.current.get(frame.time);

    if (entry && zoom < entry.minZoom - rasterSlack) {
      live.current.settle(frame.time);
    }
  }, [frame, zoom, rasterSlack]);

  // While playing, the next frame loads behind the current one.
  useEffect(() => {
    const next = playing ? frames[index >= to ? from : index + 1] : undefined;

    if (next) {
      live.current.ensureEntry(next);
    }
  }, [playing, frames, index, from, to]);

  // A forecast frame whose moment has passed means the list is behind.
  useEffect(() => {
    if (frame?.forecast && frame.time * 1000 <= Date.now()) {
      live.current.refreshFrames();
    }
  }, [frame]);

  useEffect(() => {
    if (!map) {
      return;
    }

    // A frame settles once all its tiles in view have answered: told by
    // `sourcedata`, or by `error` where the last of them failed.
    const onSourceEvent = (e: object) => {
      // A tile's `error` carries its source's id too, though it's untyped.
      const id = (e as { sourceId?: string }).sourceId;

      if (
        !id?.startsWith(SOURCE_PREFIX) ||
        // Told of its removal too, when asking whether it is loaded is an error.
        !map.getSource(id) ||
        !map.isSourceLoaded(id)
      ) {
        return;
      }

      for (const [frameTime, entry] of entriesRef.current) {
        if (entry.id === id && entry.ok + entry.failed > 0) {
          live.current.settle(frameTime);
        }
      }
    };

    // Kept frames would each fetch the new area; only the shown and the asked
    // for stay, the rest rebuilt as the loop comes round.
    const onMoveEnd = () =>
      live.current.dropFrames(shownRef.current, wantedRef.current);

    map.on('sourcedata', onSourceEvent);

    map.on('error', onSourceEvent);

    map.on('moveend', onMoveEnd);

    return () => {
      map.off('sourcedata', onSourceEvent);

      map.off('error', onSourceEvent);

      map.off('moveend', onMoveEnd);
    };
  }, [map]);

  useEffect(
    () => () => {
      for (const entry of entriesRef.current.values()) {
        entry.unsubscribe();
      }

      entriesRef.current.clear();

      shownRef.current = undefined;

      wantedRef.current = undefined;

      setRadarPool([]);
    },
    [],
  );

  return null;
}
