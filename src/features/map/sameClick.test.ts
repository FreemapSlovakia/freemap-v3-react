import type { LatLon } from '@shared/types/common.js';
import { expect, it, vi } from 'vitest';
import { sameClick } from './sameClick.js';

const ON_LINE = { lat: 1, lon: 1 };

const BESIDE = { lat: 1.1, lon: 1 };

let snap: LatLon | undefined;

vi.mock('./mapController.js', () => ({
  getMapController: () => ({
    toPoint: () => ({ x: 0, y: 0 }),
    snapAt: () => snap,
  }),
}));

const click = (options: Partial<Parameters<typeof sameClick>[0]>) =>
  sameClick({
    target: ON_LINE,
    clicked: BESIDE,
    takesClick: false,
    snapping: true,
    skip: () => false,
    ...options,
  })?.ctrl;

it('is a plain one where nothing is near, whatever the toggle', () => {
  snap = undefined;

  expect(click({ target: BESIDE })).toBe(false);

  expect(click({ target: BESIDE, snapping: false })).toBe(false);

  expect(click({ target: BESIDE, takesClick: true })).toBe(true);
});

it('takes Ctrl where the menu snapped and the toggle is off, or the reverse', () => {
  snap = ON_LINE;

  expect(click({})).toBe(false);

  expect(click({ snapping: false })).toBe(true);

  expect(click({ target: BESIDE })).toBe(true);

  expect(click({ target: BESIDE, snapping: false })).toBe(false);
});

it('is none where no click puts it there', () => {
  snap = ON_LINE;

  expect(click({ canSnapTo: () => false })).toBeUndefined();

  // Only a plain click would snap, and a feature takes it.
  expect(click({ takesClick: true })).toBeUndefined();
});
