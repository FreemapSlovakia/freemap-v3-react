import { describe, expect, it } from 'vitest';
import { pickTop } from './overlayInteraction.js';

const hit = (id: string, type: string) => ({ layer: { id, type } });

describe('pickTop', () => {
  it('takes the topmost', () => {
    const marker = hit('marker', 'symbol');

    expect(pickTop([marker, hit('line', 'line')])).toBe(marker);
  });

  it('takes a line under an area over the area', () => {
    const line = hit('route', 'line');

    expect(pickTop([hit('town', 'fill'), line])).toBe(line);
  });

  it('takes the topmost area where there is nothing else', () => {
    const town = hit('town', 'fill');

    expect(pickTop([town, hit('polygon', 'fill')])).toBe(town);

    expect(pickTop([])).toBeUndefined();
  });
});
