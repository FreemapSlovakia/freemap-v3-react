import { useEffect } from 'react';

let active = 0;

/**
 * Whether a click with these keys is the map's even over a feature: Ctrl or
 * Cmd, held as a mouse or key event says.
 */
export const isClickThrough = (
  event: Pick<MouseEvent, 'ctrlKey' | 'metaKey'>,
): boolean => active > 0 && (event.ctrlKey || event.metaKey);

/** Hands Ctrl/Cmd+clicks on features to the map while `enabled`. */
export function useClickThrough(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    active += 1;

    return () => {
      active -= 1;
    };
  }, [enabled]);
}
