import { makeDrawingStyle } from '@features/drawing/model/reducers/drawingSettingsReducer.js';
import { describe, expect, it } from 'vitest';
import { headlessDrawingStyle } from './headlessStyle.js';

const base = { ...makeDrawingStyle('#ff00ff', 4), markerType: 'ring' as const };

describe('headlessDrawingStyle', () => {
  it("takes Leaflet's defaults for what is unset", () => {
    expect(headlessDrawingStyle({}, base)).toEqual({
      ...base,
      color: '#3388ff',
      width: 3,
      fillColor: '#3388ff33',
      dashArray: [],
      lineCap: 'round',
      lineJoin: 'round',
    });
  });

  it('reads path options', () => {
    expect(
      headlessDrawingStyle(
        {
          color: 'red',
          opacity: 0.5,
          weight: 6,
          fillColor: '#00ff00',
          fillOpacity: 1,
          dashArray: '5, 10',
          lineCap: 'butt',
        },
        base,
      ),
    ).toEqual({
      ...base,
      color: '#ff000080',
      width: 6,
      fillColor: '#00ff00',
      dashArray: [5, 10],
      lineCap: 'butt',
      lineJoin: 'round',
    });
  });

  it('draws no outline for stroke: false', () => {
    expect(headlessDrawingStyle({ stroke: false }, base).color).toBe(
      '#3388ff00',
    );
  });

  it('leaves an area unfilled for fill: false', () => {
    expect(headlessDrawingStyle({ fill: false }, base).fillColor).toBe(
      '#3388ff00',
    );
  });
});
