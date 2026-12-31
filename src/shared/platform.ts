export const isMac = /Mac/.test(navigator.platform);

/** Whether the main pointer is a mouse rather than a finger. */
export const canHover = () =>
  window.matchMedia?.('(hover: hover)').matches ?? true;
