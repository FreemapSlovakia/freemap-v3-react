import type { Selection } from './actions.js';
import type { RootState } from './store.js';

/** The parts of the map's own UI the embedder chooses with `embed=`. */
export const EMBED_OPTIONS = [
  'search',
  'mapSwitch',
  'locateMe',
  'legend',
  'elevationChart',
  'fullscreen',
  'lookup',
  'mapViewMenu',
] as const;

export type EmbedOption = (typeof EMBED_OPTIONS)[number];

/**
 * The `embed=` flag that changes `option` from its default: search is opted
 * into, the rest out of, as `no<Option>`, so an older embed keeps what it had.
 */
export const embedFlag = (option: EmbedOption): string =>
  option === 'search'
    ? option
    : `no${option[0].toUpperCase()}${option.slice(1)}`;

/** Whether an embed with no `embed=` shows `option`. */
export const shownByDefault = (option: EmbedOption): boolean =>
  option !== 'search';

/** Whether the UI shows `option`: always outside an embed, in one as `embed=` says. */
export function embedShows(
  embedFeatures: readonly string[],
  option: EmbedOption,
): boolean {
  return (
    !window.fmEmbedded ||
    embedFeatures.includes(embedFlag(option)) !== shownByDefault(option)
  );
}

export const embedShowsSelector =
  (option: EmbedOption) =>
  (state: RootState): boolean =>
    embedShows(state.main.embedFeatures, option);

/**
 * How much of a layer's toolbar (viewshed, radar, photos, events) an embed
 * shows: all of it, only its name, or none. Minimal unless `embed=` says.
 */
export type LayerToolbars = 'full' | 'minimal' | 'none';

export const LAYER_TOOLBARS_FLAGS = {
  full: 'layerToolbarsFull',
  none: 'noLayerToolbars',
} as const;

export function layerToolbars(embedFeatures: readonly string[]): LayerToolbars {
  if (!window.fmEmbedded || embedFeatures.includes(LAYER_TOOLBARS_FLAGS.full)) {
    return 'full';
  }

  return embedFeatures.includes(LAYER_TOOLBARS_FLAGS.none) ? 'none' : 'minimal';
}

export const layerToolbarsSelector = (state: RootState): LayerToolbars =>
  layerToolbars(state.main.embedFeatures);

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
