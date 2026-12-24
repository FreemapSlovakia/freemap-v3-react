import type { LatLon } from '@shared/types/common.js';

let pending: ((at: LatLon | null) => void) | undefined;

/** Waits for the visitor's pick; null when the picking ends without one. */
export function awaitEmbedPick(): Promise<LatLon | null> {
  pending?.(null);

  return new Promise((resolve) => {
    pending = resolve;
  });
}

/** Answers the pick awaited, if any; null cancels it. */
export function answerEmbedPick(at: LatLon | null): void {
  const resolve = pending;

  pending = undefined;

  resolve?.(at);
}
