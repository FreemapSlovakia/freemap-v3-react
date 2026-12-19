import { describe, expect, it } from 'vitest';
import {
  fromWorldPixel,
  project,
  toWorldPixel,
  unproject,
} from './webMercator.js';

describe('webMercator', () => {
  it('projects to EPSG:3857 metres', () => {
    const { x, y } = project({ lat: 48.5, lon: 17.5 });

    expect(x).toBeCloseTo(1948091.09, 1);

    expect(y).toBeCloseTo(6190443.81, 1);
  });

  it('round-trips and keeps longitudes past 180°', () => {
    const at = { lat: -33.9, lon: 190 };

    const back = unproject(project(at));

    expect(back.lat).toBeCloseTo(at.lat, 9);

    expect(back.lon).toBeCloseTo(at.lon, 9);
  });

  it('puts the world in 256 · 2^zoom pixels', () => {
    const middle = toWorldPixel({ lat: 0, lon: 0 }, 2);

    expect(middle.x).toBeCloseTo(512, 9);

    expect(middle.y).toBeCloseTo(512, 9);

    const nw = toWorldPixel({ lat: 85.0511287798, lon: -180 }, 0);

    expect(nw.x).toBeCloseTo(0, 6);

    expect(nw.y).toBeCloseTo(0, 6);

    const back = fromWorldPixel(
      toWorldPixel({ lat: 48.5, lon: 17.5 }, 13.5),
      13.5,
    );

    expect(back.lat).toBeCloseTo(48.5, 9);

    expect(back.lon).toBeCloseTo(17.5, 9);
  });
});
