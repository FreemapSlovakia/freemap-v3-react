import { afterEach, describe, expect, it, vi } from 'vitest';
import { probe, sampleTileUrls } from './corsProbe.js';

const view = { lat: 48.15, lon: 17.11, zoom: 12 };

describe('sampleTileUrls', () => {
  it('samples the view and two coarser zooms, in the zoom range', () => {
    expect(
      sampleTileUrls('https://t.example/{z}/{x}/{-y}.png', view, 8),
    ).toEqual([
      'https://t.example/12/2242/2674.png',
      'https://t.example/9/280/334.png',
    ]);
  });

  it('samples nothing where a token is left unfilled', () => {
    expect(
      sampleTileUrls('https://t.example/{z}/{x}/{y}.png?key={apikey}', view),
    ).toEqual([]);
  });
});

describe('probe', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const answering = (statuses: number[]) => {
    const fetch = vi.fn(async () => {
      const status = statuses.shift() ?? 200;

      return new Response(null, { status });
    });

    vi.stubGlobal('fetch', fetch);

    return fetch;
  };

  const signal = new AbortController().signal;

  it('takes a 404 only where every sample answers it', async () => {
    answering([404, 200]);

    expect(await probe(['a', 'b', 'c'], signal)).toEqual({ kind: 'ok' });

    answering([404, 404, 404]);

    expect(await probe(['a', 'b', 'c'], signal)).toEqual({
      kind: 'status',
      status: 404,
    });
  });

  it('tells no CORS from no answer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        if (init?.mode === 'no-cors') {
          return new Response(null, { status: 200 });
        }

        throw new TypeError('Failed to fetch');
      }),
    );

    expect(await probe(['a'], signal)).toEqual({ kind: 'noCors' });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );

    expect(await probe(['a'], signal)).toEqual({ kind: 'unreachable' });
  });
});
