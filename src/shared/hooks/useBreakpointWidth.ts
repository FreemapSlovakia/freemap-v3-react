import {
  type Breakpoint,
  getMinWidthForBreakpoint,
} from '@shared/breakpoints.js';
import { type RefObject, useLayoutEffect, useState } from 'react';

const DESCENDING: Breakpoint[] = ['xxl', 'xl', 'lg', 'md', 'sm', 'xs'];

function snap(width: number): number {
  return getMinWidthForBreakpoint(
    DESCENDING.find((bp) => width >= getMinWidthForBreakpoint(bp)) ?? 'xs',
  );
}

/**
 * The element's width for a `BreakpointsProvider`, snapped down to the
 * breakpoint it reaches, so a resize re-renders only when a breakpoint flips;
 * null until measured. The element must mount and unmount with the caller.
 */
export function useBreakpointWidth(
  ref: RefObject<HTMLElement | null>,
): number | null {
  const [width, setWidth] = useState<number | null>(null);

  // Layout effect: measured before the first paint, not a frame after it.
  useLayoutEffect(() => {
    const el = ref.current;

    if (!el) {
      return;
    }

    setWidth(snap(el.getBoundingClientRect().width));

    // The same box as the first read, so a breakpoint can't flip on no change.
    const observer = new ResizeObserver(() => {
      setWidth(snap(el.getBoundingClientRect().width));
    });

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [ref]);

  return width;
}
