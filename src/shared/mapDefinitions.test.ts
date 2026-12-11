import { describe, expect, it } from 'vitest';
import { withAliasSetups } from './mapDefinitions.js';

describe('withAliasSetups', () => {
  it('sets up the shading map over the surface for the retired surface shading', () => {
    expect(withAliasSetups(['X', '6'], { X: { opacity: 0.5 } })).toEqual({
      X: { opacity: 0.5 },
      h: { elevationModel: 'dsm' },
    });
  });

  it("keeps the replacement's own setup when it is named too", () => {
    const setups = { h: { opacity: 0.8 } };

    expect(withAliasSetups(['6', 'h'], setups)).toBe(setups);
  });

  it('returns the setups untouched when no removed map is named', () => {
    expect(withAliasSetups(['X'], undefined)).toBeUndefined();
  });
});
