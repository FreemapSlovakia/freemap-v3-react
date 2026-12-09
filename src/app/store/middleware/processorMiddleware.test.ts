import { createAction } from '@reduxjs/toolkit';
import type { Dispatch } from 'redux';
import { describe, expect, it } from 'vitest';
import type { RootState } from '../store.js';
import {
  createProcessorMiddleware,
  type Processor,
  whenProcessed,
} from './processorMiddleware.js';

const act = createAction<number>('TEST_ACT');

function run(...processors: Processor<typeof act>[]) {
  const middleware = createProcessorMiddleware();

  middleware.processors.push(...(processors as Processor[]));

  const dispatch: Dispatch = (a) => a;

  const handle = middleware({
    getState: () => ({}) as RootState,
    dispatch,
  })((a) => a);

  const action = act(1);

  handle(action);

  return whenProcessed(action);
}

describe('whenProcessed', () => {
  it('is true once the handler succeeds', async () => {
    expect(await run({ actionCreator: act, handle: async () => {} })).toBe(
      true,
    );
  });

  it('is false when the handler throws under an errorKey', async () => {
    expect(
      await run({
        actionCreator: act,
        errorKey: 'general.operationError',
        handle: async () => {
          throw new Error('x');
        },
      }),
    ).toBe(false);
  });

  it('is false when the handler rejects without an errorKey', async () => {
    expect(
      await run({
        actionCreator: act,
        handle: async () => {
          throw new Error('x');
        },
      }),
    ).toBe(false);
  });

  it('is false when the handler reports through toastError', async () => {
    expect(
      await run({
        actionCreator: act,
        handle: async ({ toastError }) => {
          await toastError(
            new Error('x'),
            async () => ({ e: ({ err }: { err: unknown }) => String(err) }),
            'e',
          );
        },
      }),
    ).toBe(false);
  });

  it('ignores a processor that does not match the action by type', async () => {
    expect(
      await run(
        { actionCreator: act, handle: async () => {} },
        {
          statePredicate: () => true,
          handle: async () => {
            throw new Error('x');
          },
        },
      ),
    ).toBe(true);
  });

  it('waits for every matching processor, not the first failure', async () => {
    let slowDone = false;

    const outcome = await run(
      {
        actionCreator: act,
        handle: async () => {
          throw new Error('x');
        },
      },
      {
        actionCreator: act,
        handle: async () => {
          await new Promise((resolve) => setTimeout(resolve, 10));

          slowDone = true;
        },
      },
    );

    expect([outcome, slowDone]).toEqual([false, true]);
  });

  it('is true for an action it never saw', async () => {
    expect(await whenProcessed(act(2))).toBe(true);
  });
});
