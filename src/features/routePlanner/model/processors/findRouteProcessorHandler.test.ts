import { reducers } from '@app/store/rootReducer.js';
import { combineReducers } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { routePlannerSetMode, routePlannerSetStart } from '../actions.js';
import handle, {
  ghManeuver,
  splitByPushing,
} from './findRouteProcessorHandler.js';

const rootReducer = combineReducers(reducers);

describe('refused isochrone', () => {
  afterEach(() => {
    vi.unstubAllGlobals();

    vi.unstubAllEnvs();
  });

  async function messageFor(message: string) {
    vi.stubEnv('GRAPHHOPPER_URL', 'https://graphhopper.test');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ message }, { status: 400 })),
    );

    const action = routePlannerSetStart({ lat: 48.78, lon: 9.18 });

    const state = [routePlannerSetMode('isochrone'), action].reduce(
      rootReducer,
      rootReducer(undefined, { type: 'init' }),
    );

    const dispatch = vi.fn();

    await handle({
      dispatch,
      getState: () => state,
      action,
    } as unknown as Parameters<typeof handle>[0]);

    return dispatch.mock.calls.map(([a]) => a.payload?.messageKey).at(-1);
  }

  it('asks for a lower limit when the area is too large', async () => {
    await expect(
      messageFor('Area too large - maximum number of nodes exceeded: 3000000'),
    ).resolves.toBe('isochroneTooLarge');
  });

  it('says nothing was found when the point is off the roads', async () => {
    await expect(messageFor('Point not found:48.78,9.18')).resolves.toBe(
      'routeNotFound',
    );
  });

  it('throws on any other refusal', async () => {
    await expect(messageFor('profile parameter required')).rejects.toThrow(
      '400',
    );
  });
});

describe('ghManeuver', () => {
  it('departs only at the start of the path', () => {
    expect(ghManeuver(0, true)).toEqual({ type: 'depart' });

    expect(ghManeuver(0, false)).toEqual({ type: 'continue' });
  });

  it('keeps the turn of the instruction after a via point', () => {
    expect(ghManeuver(2, false)).toEqual({ type: 'turn', modifier: 'right' });
  });

  it('arrives even where the path is a lone finish', () => {
    expect(ghManeuver(4, true)).toEqual({ type: 'arrive' });

    expect(ghManeuver(5, false)).toEqual({ type: 'arrive' });
  });

  it('maps forks, roundabouts and u-turns', () => {
    expect(ghManeuver(-7, false)).toEqual({
      type: 'fork',
      modifier: 'slight left',
    });

    expect(ghManeuver(6, false)).toEqual({ type: 'roundabout' });

    expect(ghManeuver(-6, false)).toEqual({ type: 'exit roundabout' });

    expect(ghManeuver(8, false)).toEqual({ type: 'turn', modifier: 'uturn' });
  });
});

describe('splitByPushing', () => {
  // A dismount runs a point or two where an instruction runs tens, so the whole
  // instruction is never inside one — which is why the pushed stretch has to
  // become a step of its own to be drawn dotted.
  it('cuts an instruction around the stretch that must be walked', () => {
    expect(splitByPushing(4, 7, [[5, 6]])).toEqual([
      { from: 4, to: 5, pushing: false },
      { from: 5, to: 6, pushing: true },
      { from: 6, to: 7, pushing: false },
    ]);
  });

  it('leaves an instruction that needs no dismount whole', () => {
    expect(splitByPushing(9, 64, [[5, 6]])).toEqual([
      { from: 9, to: 64, pushing: false },
    ]);
  });

  it('marks an instruction that is entirely pushed', () => {
    expect(splitByPushing(10, 20, [[8, 25]])).toEqual([
      { from: 10, to: 20, pushing: true },
    ]);
  });

  it('handles a dismount reaching past one end', () => {
    expect(splitByPushing(10, 20, [[5, 15]])).toEqual([
      { from: 10, to: 15, pushing: true },
      { from: 15, to: 20, pushing: false },
    ]);
  });

  it('yields one run when there is nothing to push', () => {
    expect(splitByPushing(0, 12, [])).toEqual([
      { from: 0, to: 12, pushing: false },
    ]);
  });

  // `FINISH` and `REACHED_VIA` arrive as `[n, n]`. Cutting an empty interval
  // yields no step at all, which the leg joining reads as a missing connector.
  it('still yields a step for a zero-length interval', () => {
    expect(splitByPushing(394, 394, [])).toEqual([
      { from: 394, to: 394, pushing: false },
    ]);

    expect(splitByPushing(5, 5, [[4, 8]])).toEqual([
      { from: 5, to: 5, pushing: true },
    ]);
  });
});
