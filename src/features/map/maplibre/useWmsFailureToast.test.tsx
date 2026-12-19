import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { DrawnLayer } from './drawnLayers.js';
import { noteTileOutcome } from './tileOutcomes.js';
import { useWmsFailureToast } from './useWmsFailureToast.js';

const dispatch = vi.hoisted(() => vi.fn());

vi.mock('react-redux', async (original) => ({
  ...(await original<object>()),
  useDispatch: () => dispatch,
}));

vi.mock('@features/l10n/l10nInjector.js', () => ({
  useMessages: () => undefined,
}));

const wms = (id: string, type: string): DrawnLayer => ({
  kind: 'raster',
  id,
  wms: type,
  tiles: [],
  tileSize: 256,
  minZoom: undefined,
  maxzoom: 22,
  opacity: 1,
});

const X = wms('key', 'X');

const Y = wms('other', 'Y');

function Probe({ layers }: { layers: DrawnLayer[] }) {
  useWmsFailureToast(layers, {});

  return null;
}

let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  vi.useFakeTimers();

  dispatch.mockClear();

  root = createRoot(document.createElement('div'));

  act(() => root.render(<Probe layers={[X]} />));
});

afterEach(() => {
  act(() => root.unmount());

  vi.useRealTimers();

  vi.unstubAllGlobals();
});

test('tells once when no tile arrives', () => {
  noteTileOutcome('key', false);

  noteTileOutcome('key', false);

  vi.advanceTimersByTime(3000);

  expect(dispatch).toHaveBeenCalledTimes(1);

  expect(dispatch.mock.calls[0]?.[0].payload).toMatchObject({
    id: 'server-X',
    messageParams: { name: '{X}' },
  });
});

test('stays silent when a tile arrives right after a failed one', () => {
  noteTileOutcome('key', false);

  noteTileOutcome('key', true);

  vi.advanceTimersByTime(3000);

  expect(dispatch).not.toHaveBeenCalled();
});

test('stays silent when the last tile of a drawn view times out', () => {
  noteTileOutcome('key', true);

  vi.advanceTimersByTime(30_000);

  noteTileOutcome('key', false);

  vi.advanceTimersByTime(3000);

  expect(dispatch).not.toHaveBeenCalled();
});

test('tells when a server that worked stops', () => {
  noteTileOutcome('key', true);

  vi.advanceTimersByTime(61_000);

  noteTileOutcome('key', false);

  vi.advanceTimersByTime(3000);

  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('keeps what it knows of a map while others come and go', () => {
  noteTileOutcome('key', false);

  act(() => root.render(<Probe layers={[Y, X]} />));

  vi.advanceTimersByTime(3000);

  expect(dispatch).toHaveBeenCalledTimes(1);

  noteTileOutcome('key', true);

  act(() => root.render(<Probe layers={[X]} />));

  noteTileOutcome('key', false);

  vi.advanceTimersByTime(3000);

  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('stays silent about a map switched off meanwhile', () => {
  noteTileOutcome('key', false);

  act(() => root.render(<Probe layers={[Y]} />));

  vi.advanceTimersByTime(3000);

  expect(dispatch).not.toHaveBeenCalled();
});
