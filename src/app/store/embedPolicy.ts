import type { Selection } from './actions.js';
import type { RootState } from './store.js';

/** A part of the map's own UI the embedder chooses with `embed=`. */
export type EmbedOption = 'search' | 'mapSwitch' | 'locateMe';

/**
 * Whether the UI shows `option`: always outside an embed, in one as its
 * `embed=` says — search is opted into, the others out of.
 */
export function embedShows(
  embedFeatures: readonly string[],
  option: EmbedOption,
): boolean {
  if (!window.fmEmbedded) {
    return true;
  }

  switch (option) {
    case 'search':
      return embedFeatures.includes('search');

    case 'mapSwitch':
      return !embedFeatures.includes('noMapSwitch');

    case 'locateMe':
      return !embedFeatures.includes('noLocateMe');
  }
}

export const embedShowsSelector =
  (option: EmbedOption) =>
  (state: RootState): boolean =>
    embedShows(state.main.embedFeatures, option);

// Their panels hide every editing action in an embed.
const EMBED_SELECTABLE: ReadonlySet<Selection['type']> = new Set([
  'tracking',
  'wiki',
  'objects',
  'search',
  'osm-note',
]);

/** Whether a feature of `type` can be selected here. */
export const selectable = (type: Selection['type']): boolean =>
  !window.fmEmbedded || EMBED_SELECTABLE.has(type);
