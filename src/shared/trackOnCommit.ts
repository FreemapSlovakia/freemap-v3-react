import { trackMatomo } from './trackMatomo.js';

/**
 * The native `change`, which React's `onChange` isn't: it fires once a drag or
 * a key press has moved the slider, wherever the pointer is let go. Each ref is
 * made at module level, so it stays one function and doesn't re-attach.
 */
export const trackOnCommit =
  (action: string) => (el: HTMLInputElement | null) => {
    if (!el) {
      return;
    }

    const track = () =>
      trackMatomo(['trackEvent', 'MapSettings', action, Number(el.value)]);

    el.addEventListener('change', track);

    return () => el.removeEventListener('change', track);
  };
