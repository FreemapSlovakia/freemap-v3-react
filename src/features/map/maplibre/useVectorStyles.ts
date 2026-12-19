import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import type { StyleSpecification } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DrawnLayer, VectorLayerSpec } from './drawnLayers.js';
import { useServerFailureToast } from './useServerFailureToast.js';

const RETRY_MS = 30_000;

/** A failure that asking again won't mend: a wrong URL, or no style there. */
class PermanentError extends Error {}

const requests = new Map<string, Promise<StyleSpecification>>();

function fetchStyle(url: string): Promise<StyleSpecification> {
  let request = requests.get(url);

  if (!request) {
    // The validator is large, and only vector maps need it.
    const validator = import(
      /* webpackChunkName: "style-validator" */
      './validParts.js'
    );

    // Awaited only once the style is in, which may fail first.
    validator.catch(() => {});

    request = fetch(url).then((res) => {
      if (!res.ok) {
        const message = `style ${url}: HTTP ${res.status}`;

        throw res.status < 500 && res.status !== 429 && res.status !== 408
          ? new PermanentError(message)
          : new Error(message);
      }

      return res.json().then(async (json: unknown) => {
        // A custom map's URL may name anything, a TileJSON say.
        if (
          typeof json !== 'object' ||
          json === null ||
          typeof (json as StyleSpecification).sources !== 'object' ||
          !Array.isArray((json as StyleSpecification).layers)
        ) {
          throw new PermanentError(`style ${url}: not a style`);
        }

        const { validParts } = await validator;

        return validParts(json as StyleSpecification);
      });
    });

    // A failure is tried again the next time the style is wanted.
    request.catch(() => requests.delete(url));

    requests.set(url, request);
  }

  return request;
}

/**
 * The style JSONs of the vector layers, by URL, each once it has arrived. One
 * that fails is said so once and, unless for good, asked for again, also as the
 * network returns.
 */
export function useVectorStyles(
  layers: DrawnLayer[],
  mapById: Readonly<Record<string, MapRef>>,
): Readonly<Record<string, StyleSpecification>> {
  const [styles, setStyles] = useState<Record<string, StyleSpecification>>({});

  const tellFailure = useServerFailureToast(mapById);

  const vectorLayers = useMemo(
    () =>
      layers.filter(
        (layer): layer is VectorLayerSpec => layer.kind === 'vector',
      ),
    [layers],
  );

  const latestLayers = useRef(vectorLayers);

  useEffect(() => {
    latestLayers.current = vectorLayers;
  }, [vectorLayers]);

  // The failed styles told of, kept while other maps come and go.
  const toldRef = useRef(new Set<string>());

  const key = vectorLayers.map((layer) => layer.url).join('\n');

  useEffect(() => {
    let cancelled = false;

    // The retry timers of the styles that failed.
    const failed = new Map<string, number>();

    const urls = new Set(key ? key.split('\n') : []);

    const told = toldRef.current.intersection(urls);

    toldRef.current = told;

    function load(url: string) {
      window.clearTimeout(failed.get(url));

      failed.delete(url);

      fetchStyle(url).then(
        (style) => {
          if (!cancelled) {
            told.delete(url);

            setStyles((prev) =>
              prev[url] === style ? prev : { ...prev, [url]: style },
            );
          }
        },
        (err: unknown) => {
          if (cancelled) {
            return;
          }

          if (!(err instanceof PermanentError)) {
            failed.set(
              url,
              window.setTimeout(() => load(url), RETRY_MS),
            );
          }

          const layer = latestLayers.current.find((layer) => layer.url === url);

          if (layer && !told.has(url) && tellFailure(layer.type)) {
            told.add(url);

            console.error(err);
          }
        },
      );
    }

    function retry() {
      for (const url of failed.keys()) {
        load(url);
      }
    }

    for (const url of urls) {
      load(url);
    }

    window.addEventListener('online', retry);

    return () => {
      cancelled = true;

      window.removeEventListener('online', retry);

      for (const timer of failed.values()) {
        window.clearTimeout(timer);
      }
    };
  }, [key, tellFailure]);

  return styles;
}
