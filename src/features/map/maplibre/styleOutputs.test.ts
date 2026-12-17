import { createExpression } from '@maplibre/maplibre-gl-style-spec';
import { describe, expect, it } from 'vitest';
import { multiply } from './styleOutputs.js';

/** An opacity halved, as MapLibre draws it for a feature. */
function halved(value: unknown, properties: Record<string, unknown>) {
  const expression = createExpression(
    multiply(value, 0.5, { fallback: 1 }),
    'line-opacity',
  );

  if (expression.result === 'error') {
    throw new Error(expression.value[0]?.message);
  }

  return expression.value.evaluate({ zoom: 5 }, { type: 2, properties });
}

describe('multiply', () => {
  it('multiplies what a feature gives, or the default where it gives none', () => {
    expect(halved(['get', 'o'], { o: 0.4 })).toBeCloseTo(0.2);
    expect(halved(['get', 'o'], {})).toBeCloseTo(0.5);
    expect(halved(['coalesce', ['get', 'o'], 0.6], {})).toBeCloseTo(0.3);
    expect(halved(['step', ['zoom'], ['get', 'o'], 10, 1], {})).toBeCloseTo(
      0.5,
    );
  });
});
