/**
 * `moveend` says the view settled, never who moved it; this marker tells the
 * handler when the app did.
 */

/**
 * Marks the window in which the app drives the view to catch up with the store:
 * `jumpTo`/`easeTo` fire `moveend` synchronously, e.g. for an animation they cut
 * short. An animation's trailing `moveend` lands outside it, so a drag that
 * interrupts one still reports as a user gesture.
 */
let programmaticDepth = 0;

export function duringProgrammaticMove<T>(fn: () => T): T {
  programmaticDepth++;

  try {
    return fn();
  } finally {
    programmaticDepth--;
  }
}

export function isProgrammaticMove(): boolean {
  return programmaticDepth > 0;
}
