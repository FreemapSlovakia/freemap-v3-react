import type { StyleSpecification } from 'maplibre-gl';
import { useEffect, useState } from 'react';

const requests = new Map<string, Promise<StyleSpecification>>();

function fetchStyle(url: string): Promise<StyleSpecification> {
  let request = requests.get(url);

  if (!request) {
    request = fetch(url).then((res) => {
      if (!res.ok) {
        throw new Error(`style ${url}: HTTP ${res.status}`);
      }

      return res.json().then(async (json: unknown) => {
        // A custom map's URL may name anything, a TileJSON say.
        if (
          typeof json !== 'object' ||
          json === null ||
          typeof (json as StyleSpecification).sources !== 'object' ||
          !Array.isArray((json as StyleSpecification).layers)
        ) {
          throw new Error(`style ${url}: not a style`);
        }

        // The validator is large, and only vector maps need it.
        const { validParts } = await import(
          /* webpackChunkName: "style-validator" */
          './validParts.js'
        );

        return validParts(json as StyleSpecification);
      });
    });

    // A failure is tried again the next time the style is wanted.
    request.catch(() => requests.delete(url));

    requests.set(url, request);
  }

  return request;
}

/** The style JSONs at these URLs, by URL, each once it has arrived. */
export function useVectorStyles(
  urls: string[],
): Readonly<Record<string, StyleSpecification>> {
  const [styles, setStyles] = useState<Record<string, StyleSpecification>>({});

  const key = urls.join('\n');

  useEffect(() => {
    let cancelled = false;

    for (const url of key ? key.split('\n') : []) {
      fetchStyle(url).then(
        (style) => {
          if (!cancelled) {
            setStyles((prev) =>
              prev[url] === style ? prev : { ...prev, [url]: style },
            );
          }
        },
        (err: unknown) => {
          console.error(err);
        },
      );
    }

    return () => {
      cancelled = true;
    };
  }, [key]);

  return styles;
}
