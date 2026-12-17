import { describe, expect, it } from 'vitest';
import {
  type ProtocolTileOptions,
  parseProtocolTile,
  protocolTiles,
} from './protocolTiles.js';

const template = 'https://x.test/{z}/{x}/{y}?a=1&b=2';

const fill = (url: string) =>
  url.replace('{z}', '3').replace('{x}', '2').replace('{y}', '1');

describe('parseProtocolTile', () => {
  it.each<ProtocolTileOptions>([
    {},
    {
      coverage: {
        url: '/c.json',
        skip: 'none',
        fallback: { template: 'https://y.test/{z}', maxZoom: 14 },
      },
      attribution: 'X',
      tag: 'k',
      browsed: true,
      overzoom: 3,
    },
    { coverage: { url: '/c.json', skip: 'full' }, shading: 's' },
    { proxy: { type: 'W', always: true } },
    { proxy: { type: 'W', tile: true, scale: 2 } },
    { premium: { fromZoom: 18, token: true } },
    { premium: { fromZoom: 18, locked: { masked: true } } },
    { premium: { fromZoom: 18, locked: { text: '' } } },
    { premium: { fromZoom: 18, locked: { text: 'More' } } },
  ])('reads back what `protocolTiles` writes: %j', (options) => {
    const [url] = protocolTiles([template], options) as [string];

    const parsed = parseProtocolTile(fill(url));

    expect(parsed.coords).toEqual({ z: 3, x: 2, y: 1 });

    expect(parsed.template).toBe(template);

    expect(parsed.options).toMatchObject(options);

    // Nothing read that wasn't written.
    expect(protocolTiles([template], parsed.options)).toEqual([url]);
  });
});
