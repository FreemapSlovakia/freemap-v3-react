import { useMessages } from '@features/l10n/l10nInjector.js';
import { distanceTo } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import type { LatLon } from '@shared/types/common.js';
import {
  type PhotonFeature,
  PhotonResponseSchema,
  photonDisplayName,
  photonLandmarkName,
  photonReverseUrl,
  photonSettlementName,
  photonStreet,
} from '@shared/types/photonResult.js';
import { useEffect, useState } from 'react';

/**
 * `full`: the hit's whole address chain; `place`: a landmark nearby or the
 * district and town; `street`: as `place`, with the street before the town.
 */
export type PlaceNameForm = 'full' | 'place' | 'street';

type Found = { name: string; distance: number | null } | null;

/**
 * Hits by URL, in flight or answered, so reopening a form, stepping between
 * photos or many rows naming one point ask once.
 */
const hits = new Map<string, Promise<PhotonFeature | null>>();

const MAX_HITS = 200;

/** Farther than this from a place with no area, it is named with its distance. */
const NEAR_M = 1000;

/** Farther than this from the hit, its street would name somewhere else. */
const STREET_M = 100;

/**
 * Requests at once: a route forecast names dozens of points, two requests
 * each, which alone would pass the geocoder's per-IP burst of 40.
 */
const MAX_RUNNING = 4;

let running = 0;

const waiting: (() => void)[] = [];

async function limited<T>(task: () => Promise<T>): Promise<T> {
  if (running < MAX_RUNNING) {
    running++;
  } else {
    // The finishing task hands its slot over.
    await new Promise<void>((resolve) => waiting.push(resolve));
  }

  try {
    return await task();
  } finally {
    // Newest first: requests are never aborted, so what was asked last is
    // what is on screen.
    const next = waiting.pop();

    if (next) {
      next();
    } else {
      running--;
    }
  }
}

// Not aborted with the asking component: others may be waiting on it.
function fetchHit(url: string) {
  const cached = hits.get(url);

  if (cached) {
    return cached;
  }

  const hit = limited(() =>
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((json) => PhotonResponseSchema.parse(json).features[0] ?? null),
  );

  hits.set(url, hit);

  // A failure is asked again next time.
  hit.catch(() => {
    if (hits.get(url) === hit) {
      hits.delete(url);
    }
  });

  // Oldest first, as a Map iterates.
  if (hits.size > MAX_HITS) {
    hits.delete(hits.keys().next().value!);
  }

  return hit;
}

function describe(
  at: LatLon,
  form: PlaceNameForm,
  hit: PhotonFeature | null,
  landmark: PhotonFeature | null,
): Found {
  const landmarkName = landmark && photonLandmarkName(landmark.properties);

  if (!hit) {
    return landmarkName ? { name: landmarkName, distance: null } : null;
  }

  const [lon = 0, lat = 0] = hit.geometry.coordinates;

  // west, north, east, south
  const extent = hit.properties.extent;

  const clamp = (v: number, a: number, b: number) =>
    Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));

  // To a place's area where it has one, not to its centre.
  const distance = distanceTo(
    at,
    extent
      ? {
          lat: clamp(at.lat, extent[3], extent[1]),
          lon: clamp(at.lon, extent[0], extent[2]),
        }
      : { lat, lon },
  );

  // No distance: the position lies in the town the hit's address names.
  if (form !== 'full') {
    const onStreet = form === 'street' && distance < STREET_M;

    // A route point on a street is named by it, a landmark or not.
    const name =
      (!(onStreet && photonStreet(hit.properties)) && landmarkName) ||
      photonSettlementName(hit.properties, onStreet);

    return name ? { name, distance: null } : null;
  }

  return {
    name: photonDisplayName(hit.properties),
    distance: distance < NEAR_M ? null : distance,
  };
}

/**
 * What lies at `position`, by the geocoder, in the given `form`; with `full`,
 * the nearest place and its distance when the position lies outside it. Null
 * until the geocoder answers, when it knows nothing, and offline.
 */
export function usePlaceName(
  position: LatLon | null | undefined,
  form: PlaceNameForm = 'full',
): string | null {
  const online = useOnline();

  const language = useAppSelector((state) => state.l10n.language);

  const m = useMessages();

  const kmFormat = useNumberFormat({ maximumFractionDigits: 1 });

  // ~10 m: finer only splits the geocoder's cache. Also keeps the effect from
  // re-running for a new object naming the same place.
  const at = position && {
    lat: Math.round(position.lat * 1e4) / 1e4,
    lon: Math.round(position.lon * 1e4) / 1e4,
  };

  const url = at && photonReverseUrl(at, language);

  const landmarkUrl =
    at && form !== 'full' ? photonReverseUrl(at, language, true) : undefined;

  const key = url && `${form} ${url}`;

  const [found, setFound] = useState<{ key: string; found: Found }>();

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` says where `at` is and what is asked
  useEffect(() => {
    if (!key || !url || !at || !online) {
      return;
    }

    let cancelled = false;

    const run = () =>
      Promise.all([
        fetchHit(url),
        // Without a landmark, the plain hit still names the place.
        landmarkUrl ? fetchHit(landmarkUrl).catch(() => null) : null,
      ])
        .then(([hit, landmark]) => {
          if (!cancelled) {
            setFound({ key, found: describe(at, form, hit, landmark) });
          }
        })
        .catch(() => {
          // Only a hint; coordinates stay shown either way.
        });

    // Read here, not in render: the compiler would freeze a module read.
    if (hits.has(url) && (!landmarkUrl || hits.has(landmarkUrl))) {
      run();

      return () => {
        cancelled = true;
      };
    }

    // Typing a coordinate would otherwise ask once per digit.
    const timer = window.setTimeout(run, 300);

    return () => {
      window.clearTimeout(timer);

      cancelled = true;
    };
  }, [key, online]);

  const shown = key && online && found?.key === key ? found.found : null;

  if (!shown) {
    return null;
  }

  return shown.distance === null
    ? shown.name
    : (m?.general.placeAway({
        name: shown.name,
        distance: `${kmFormat.format(shown.distance / 1000)} km`,
      }) ?? shown.name);
}
