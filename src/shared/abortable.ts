/**
 * `promise`, but rejecting as soon as `signal` aborts, without cancelling the
 * promise itself: for a wait shared with others, or one that may never settle.
 */
export function abortable<T>(
  promise: Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  signal.throwIfAborted();

  const { promise: aborted, reject } = Promise.withResolvers<never>();

  const onAbort = () => reject(signal.reason);

  signal.addEventListener('abort', onAbort, { once: true });

  return Promise.race([promise, aborted]).finally(() =>
    signal.removeEventListener('abort', onAbort),
  );
}
