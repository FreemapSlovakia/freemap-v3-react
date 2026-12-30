import { isMac } from '@shared/platform.js';

/**
 * Whether a click with these keys, of either button, is the map's even over a
 * feature: Ctrl or Cmd, held as a mouse or key event says. Not Ctrl on a Mac,
 * where it makes a right click.
 */
export const isClickThrough = (
  event: Pick<MouseEvent, 'ctrlKey' | 'metaKey'>,
): boolean => event.metaKey || (event.ctrlKey && !isMac);
