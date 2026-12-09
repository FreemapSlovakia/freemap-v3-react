import {
  startProgress,
  stopProgress,
} from '@features/progress/model/actions.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import type { PayloadAction } from '@reduxjs/toolkit';
import { isAbortError } from '@shared/isAbortError.js';
import type { Leaves, MessagePaths } from '@shared/types/common.js';
import type { Action, Dispatch, Middleware } from 'redux';
import type { RootState } from '../store.js';
import { reportError } from './globalErrorHandler.js';

export type BaseActionCreator<P = any, T extends string = string> = {
  (payload: P): PayloadAction<P, T>;
  type: T;
  match: (action: unknown) => action is PayloadAction<P, T>;
};

/** Keys of `M` whose value builds a toast message from an `{ err }` payload. */
type ErrMessageKey<M> = {
  [K in keyof M]: M[K] extends (props: { err: unknown }) => string ? K : never;
}[keyof M];

/**
 * Dispatches a `danger` toast built from a lazily-loaded per-feature message
 * bundle, skipping aborted requests. Injected into processor `handle` params
 * (pre-bound to `getState`/`dispatch`), so it replaces the repeated
 * `if (AbortError) return; load messages; dispatch toast` block in handlers.
 */
export type ToastError = <
  M extends Record<string, unknown>,
  K extends ErrMessageKey<M> & Leaves<M>,
>(
  err: unknown,
  loadMessages: (language: string) => Promise<M>,
  messageKey: K,
  /** Toast id; reuse a fixed value to dedupe toasts from repeated fetches. */
  id?: string,
) => Promise<void>;

type ActionOf<T extends BaseActionCreator> = ReturnType<T>;

type ActionOfUnion<T extends BaseActionCreator[]> = ReturnType<T[number]>;

type ActionFrom<T> = T extends BaseActionCreator
  ? ActionOf<T>
  : T extends BaseActionCreator[]
    ? ActionOfUnion<T>
    : Action;

export type ProcessorHandler<T extends BaseActionCreator = BaseActionCreator> =
  (params: {
    prevState: RootState;
    getState: () => RootState;
    dispatch: Dispatch;
    action: ActionFrom<T>;
    toastError: ToastError;
  }) => void | Promise<void>;

export interface Processor<T extends BaseActionCreator = BaseActionCreator> {
  transform?: (params: {
    prevState: RootState;
    getState: () => RootState;
    dispatch: Dispatch;
    action: ActionFrom<T>;
  }) => unknown;
  handle?: ProcessorHandler<T>;
  actionCreator?: T | T[];
  actionPredicate?: (action: ActionFrom<T>) => boolean;
  statePredicate?: (state: RootState) => boolean;
  stateChangePredicate?: (state: RootState) => unknown;
  errorKey?: MessagePaths;
  id?: string;
  predicatesOperation?: 'AND' | 'OR';
}

const outcomes = new WeakMap<object, Promise<boolean>>();

/**
 * Resolves once every processor whose `actionCreator` matches `action` (the
 * object passed to `dispatch`) has finished: `false` if one failed or reported
 * an error through `toastError`, `true` otherwise, also when none matched.
 */
export function whenProcessed(action: object): Promise<boolean> {
  return outcomes.get(action) ?? Promise.resolve(true);
}

export function createProcessorMiddleware() {
  const processors: Processor[] = [];

  const processorMiddleware: Middleware<object, RootState> & {
    processors: Processor[];
  } =
    ({ getState, dispatch }) =>
    (next) =>
    (action) => {
      const prevState = getState();

      let a = action;

      for (const {
        actionCreator: actionType,
        transform,
        statePredicate,
        actionPredicate,
      } of processors) {
        if (
          transform &&
          (!actionType ||
            (Array.isArray(actionType)
              ? actionType.some((ac) => ac.match(a))
              : actionType.match(a))) &&
          (!statePredicate || statePredicate(getState())) &&
          (!actionPredicate || actionPredicate(action as any))
        ) {
          const a1 = transform({
            getState,
            dispatch,
            action: a as any,
            prevState,
          });

          if (!a1) {
            return undefined;
          }

          a = a1;
        }
      }

      const result = next(a);

      // Outcomes of the processors handling this action by its type, not those
      // a state change merely woke; each settles to whether it succeeded.
      const owned: Promise<boolean>[] = [];

      function runProcessors() {
        const promises: Promise<void>[] = [];

        for (const processor of processors) {
          const {
            actionCreator: actionType,
            handle,
            errorKey,
            id,
            statePredicate,
            stateChangePredicate,
            actionPredicate,
            predicatesOperation,
          } = processor;

          if (
            handle &&
            (predicatesOperation === 'OR'
              ? (actionType &&
                  (Array.isArray(actionType)
                    ? actionType.some((ac) => ac.match(a))
                    : actionType.match(a))) ||
                statePredicate?.(getState()) ||
                (stateChangePredicate &&
                  stateChangePredicate(getState()) !==
                    stateChangePredicate(prevState)) ||
                actionPredicate?.(action as any)
              : (!actionType ||
                  (Array.isArray(actionType)
                    ? actionType.some((ac) => ac.match(a))
                    : actionType.match(a))) &&
                (!statePredicate || statePredicate(getState())) &&
                (!stateChangePredicate ||
                  stateChangePredicate(getState()) !==
                    stateChangePredicate(prevState)) &&
                (!actionPredicate || actionPredicate(action as any)))
          ) {
            let failed = false;

            const handleError = (err: unknown) => {
              failed = true;

              if (isAbortError(err)) {
                console.log(`Canceled: ${errorKey}; Reason: `, err.message);
              } else {
                console.log('Error key: ', errorKey);

                console.error(err);

                dispatch(
                  toastsAdd({
                    id: id ?? Math.random().toString(36).slice(2),
                    messageKey: errorKey ?? 'general.operationError',
                    messageParams: { err },
                    style: 'danger',
                  }),
                );
              }
            };

            let promise: void | Promise<void> | undefined;

            const toastError: ToastError = async (
              err,
              loadMessages,
              messageKey,
              toastId,
            ) => {
              failed = true;

              if (isAbortError(err)) {
                return;
              }

              console.error(err);

              dispatch(
                toastsAdd({
                  style: 'danger',
                  messageKey,
                  messageParams: { err },
                  messageLoader: loadMessages,
                  // Errors persist by default (they're important). A repeatedly
                  // firing source can pass `toastId` to coalesce its own storm
                  // of identical errors into one toast instead of stacking.
                  ...(toastId === undefined ? {} : { id: toastId }),
                }),
              );
            };

            try {
              promise = handle({
                getState,
                dispatch,
                action: a as ActionFrom<BaseActionCreator>,
                prevState,
                toastError,
              });
            } catch (err) {
              handleError(err);
            }

            const tracked =
              promise &&
              (errorKey === undefined ? promise : promise.catch(handleError));

            if (tracked) {
              promises.push(tracked);
            }

            if (
              actionType &&
              (Array.isArray(actionType)
                ? actionType.some((ac) => ac.match(a))
                : actionType.match(a))
            ) {
              owned.push(
                Promise.resolve(tracked).then(
                  () => !failed,
                  () => false,
                ),
              );
            }
          }
        }

        return promises;
      }

      const promise = Promise.all(runProcessors());

      let isDone = false;

      const p = promise.then(
        (res) => {
          isDone = true;

          return res;
        },
        (err) => {
          isDone = true;

          throw err;
        },
      );

      if (owned.length > 0 && typeof action === 'object' && action !== null) {
        outcomes.set(
          action,
          Promise.all(owned).then((oks) => oks.every(Boolean)),
        );
      }

      // Attached here rather than inside the timer below, which a processor
      // rejecting within a microtask never reaches — its failure would then go
      // unreported and untoasted, and the rejection unhandled.
      p.catch((error) => {
        // A deliberately cancelled request (e.g. an errorKey-less processor
        // whose in-flight fetch was aborted by a newer action) is benign —
        // skip it here just as `handleError` and `toastError` do, so it
        // doesn't surface as a spurious generic processor-error toast.
        if (isAbortError(error)) {
          console.log('Canceled processor; Reason: ', error.message);

          return;
        }

        // Reported only: the toast below already tells the user, and states the
        // cause (offline, a server status) where the generic ticket-id toast
        // would just add a second box saying less.
        reportError({ kind: 'processor', error, action });

        dispatch(
          toastsAdd({
            // Fixed id: these toasts persist, and a processor failing on a
            // frequent action would otherwise stack one box per occurrence.
            id: 'processorError',
            style: 'danger',
            messageKey: 'general.processorError',
            messageParams: {
              err: error,
            },
          }),
        );
      });

      setTimeout(() => {
        if (isDone) {
          return;
        }

        const pid = Math.random();

        dispatch(startProgress(pid));

        const stop = () => {
          dispatch(stopProgress(pid));
        };

        // `then(stop, stop)` rather than `finally`, which would re-reject and
        // leave that rejection unhandled — the failure itself is handled above.
        p.then(stop, stop);
      });

      return result;
    };

  processorMiddleware.processors = processors;

  return processorMiddleware;
}
