import { afterEach, describe, expect, it } from 'vitest';
import { EMBED_OPTIONS, embedFlag, embedShows } from './embedPolicy.js';

afterEach(() => {
  window.fmEmbedded = false;
});

describe('embedShows', () => {
  it('shows everything outside an embed', () => {
    window.fmEmbedded = false;

    for (const option of EMBED_OPTIONS) {
      expect(embedShows([], option)).toBe(true);
    }
  });

  it('keeps an older embed as it was: search off, the rest on', () => {
    window.fmEmbedded = true;

    expect(embedShows([], 'search')).toBe(false);

    expect(embedShows([], 'legend')).toBe(true);

    expect(embedShows([], 'fullscreen')).toBe(true);
  });

  it('flips an option by its flag', () => {
    window.fmEmbedded = true;

    const flags = ['search', 'noMapSwitch', 'noElevationChart'];

    expect(embedShows(flags, 'search')).toBe(true);

    expect(embedShows(flags, 'mapSwitch')).toBe(false);

    expect(embedShows(flags, 'elevationChart')).toBe(false);

    expect(embedShows(flags, 'locateMe')).toBe(true);
  });

  it('names the flags the existing embeds use', () => {
    expect(embedFlag('search')).toBe('search');

    expect(embedFlag('mapSwitch')).toBe('noMapSwitch');

    expect(embedFlag('locateMe')).toBe('noLocateMe');
  });
});
