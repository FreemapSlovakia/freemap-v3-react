import { describe, expect, it } from 'vitest';
import type { Changeset } from '../model/actions.js';
import {
  changesetFeatures,
  changesetOpacity,
} from './MaplibreChangesetsResult.js';

const DAY = 24 * 60 * 60 * 1000;

const now = Date.UTC(2026, 11, 11);

const changeset = {
  id: 5,
  userName: 'zdila',
  description: 'Fixed\nthe trail',
  closedAt: new Date(now - DAY),
  bbox: [17, 48, 17.2, 48.2],
} as Changeset;

describe('changesets in MapLibre', () => {
  it('fades a changeset with its age', () => {
    expect(changesetOpacity(changeset, null, now)).toBe(1);

    expect(changesetOpacity(changeset, 2, now)).toBeCloseTo(0.8);
  });

  it('labels it always when hovered, else on hover', () => {
    const label = (hovered: number | null) =>
      changesetFeatures([changeset], {
        days: null,
        now,
        labelled: false,
        hovered,
      }).features[0]?.properties;

    expect(label(5)).toMatchObject({
      labelMode: 'permanent',
      labelName: 'zdila: ',
      labelText: 'Fixed the trail',
    });

    expect(label(null)?.labelMode).toBe('hover');
  });
});
