import { afterEach, describe, expect, it } from 'vitest';
import {
  EMBED_OPTIONS,
  type EmbedUi,
  embedFlag,
  embedShows,
  embedUiFromFlags,
  layerToolbars,
} from './embedPolicy.js';

afterEach(() => {
  window.fmEmbedded = false;
});

const legacy = (features: string[]): EmbedUi => ({ features, shown: null });

const listed = (shown: string[]): EmbedUi => ({ features: [], shown });

describe('embedShows', () => {
  it('shows everything outside an embed', () => {
    window.fmEmbedded = false;

    for (const option of EMBED_OPTIONS) {
      expect(embedShows(listed([]), option)).toBe(true);
    }
  });

  it('keeps an older embed as it was: search off, the rest on', () => {
    window.fmEmbedded = true;

    expect(embedShows(legacy([]), 'search')).toBe(false);

    expect(embedShows(legacy([]), 'legend')).toBe(true);

    expect(embedShows(legacy([]), 'fullscreen')).toBe(true);
  });

  it('flips an option by its `embed=` flag', () => {
    window.fmEmbedded = true;

    const ui = legacy(['search', 'noMapSwitch', 'noElevationChart']);

    expect(embedShows(ui, 'search')).toBe(true);

    expect(embedShows(ui, 'mapSwitch')).toBe(false);

    expect(embedShows(ui, 'elevationChart')).toBe(false);

    expect(embedShows(ui, 'locateMe')).toBe(true);
  });

  it('shows only what `embed-ui=` lists, whatever `embed=` says', () => {
    window.fmEmbedded = true;

    const ui = { features: ['noSearch'], shown: ['search', 'legend'] };

    expect(embedShows(ui, 'search')).toBe(true);

    expect(embedShows(ui, 'legend')).toBe(true);

    expect(embedShows(ui, 'mapSwitch')).toBe(false);

    expect(embedShows(listed([]), 'fullscreen')).toBe(false);
  });

  it('names the flags the existing embeds use', () => {
    expect(embedFlag('search')).toBe('search');

    expect(embedFlag('mapSwitch')).toBe('noMapSwitch');

    expect(embedFlag('locateMe')).toBe('noLocateMe');
  });
});

describe('embedUiFromFlags', () => {
  it('lists what the flags show', () => {
    window.fmEmbedded = true;

    const flags = ['search', 'noMapSwitch', 'noLayerToolbars'];

    expect(embedUiFromFlags(flags)).toEqual(
      EMBED_OPTIONS.filter((option) => embedShows(legacy(flags), option)),
    );

    expect(embedUiFromFlags([])).toContain('layerToolbars');

    expect(embedUiFromFlags(['layerToolbarsFull'])).toContain(
      'layerToolbarsFull',
    );
  });
});

describe('layerToolbars', () => {
  it('reads `embed=`: minimal unless it says otherwise', () => {
    window.fmEmbedded = true;

    expect(layerToolbars(legacy([]))).toBe('minimal');

    expect(layerToolbars(legacy(['layerToolbarsFull']))).toBe('full');

    expect(layerToolbars(legacy(['noLayerToolbars']))).toBe('none');
  });

  it('reads `embed-ui=`: none unless listed', () => {
    window.fmEmbedded = true;

    expect(layerToolbars(listed([]))).toBe('none');

    expect(layerToolbars(listed(['layerToolbars']))).toBe('minimal');

    expect(layerToolbars(listed(['layerToolbarsFull']))).toBe('full');
  });
});
