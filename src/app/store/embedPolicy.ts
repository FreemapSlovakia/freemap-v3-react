import type { Selection } from './actions.js';
import type { RootState } from './store.js';

/**
 * The parts of the map's own UI the embedder chooses: listed in `embed-ui=`,
 * or, in an embed made before it, as `embed=` flags.
 */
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

/** What an embed's URL says of its UI: `embed-ui=`, else the older `embed=`. */
export type EmbedUi = {
  /** `embed=`: flags off an embed's defaults. */
  features: readonly string[];
  /** `embed-ui=`: everything shown, or null in an embed made before it. */
  shown: readonly string[] | null;
};

/**
 * The `embed=` flag that changes `option` from its default: search is opted
 * into, the rest out of, as `no<Option>`.
 */
export const embedFlag = (option: EmbedOption): string =>
  option === 'search'
    ? option
    : `no${option[0].toUpperCase()}${option.slice(1)}`;

/** Whether an embed with neither param shows `option`. */
const shownByDefault = (option: EmbedOption): boolean => option !== 'search';

/** Whether the UI shows `option`: always outside an embed, in one as its URL says. */
export function embedShows(ui: EmbedUi, option: EmbedOption): boolean {
  if (!window.fmEmbedded) {
    return true;
  }

  return ui.shown
    ? ui.shown.includes(option)
    : ui.features.includes(embedFlag(option)) !== shownByDefault(option);
}

const embedUiOf = (state: RootState): EmbedUi => ({
  features: state.main.embedFeatures,
  shown: state.main.embedUi,
});

/** Whether an embed's `embed-maps=` leaves its switch one map or none to offer. */
const nothingToSwitch = (state: RootState): boolean => {
  const { embedMaps } = state.main;

  return (
    window.fmEmbedded &&
    embedMaps !== null &&
    new Set([...embedMaps, ...state.map.layers]).size < 2
  );
};

export const embedShowsSelector =
  (option: EmbedOption) =>
  (state: RootState): boolean =>
    embedShows(embedUiOf(state), option) &&
    !(option === 'mapSwitch' && nothingToSwitch(state));

/**
 * How much of a layer's toolbar (viewshed, radar, photos, events) an embed
 * shows: all of it, only its name, or none.
 */
export type LayerToolbars = 'full' | 'minimal' | 'none';

/** The `embed-ui=` items of the layer toolbars; none of them is none. */
export const LAYER_TOOLBARS_ITEMS = {
  full: 'layerToolbarsFull',
  minimal: 'layerToolbars',
} as const;

export function layerToolbars(ui: EmbedUi): LayerToolbars {
  if (!window.fmEmbedded) {
    return 'full';
  }

  if (ui.shown) {
    return ui.shown.includes(LAYER_TOOLBARS_ITEMS.full)
      ? 'full'
      : ui.shown.includes(LAYER_TOOLBARS_ITEMS.minimal)
        ? 'minimal'
        : 'none';
  }

  // `embed=`: minimal unless it says otherwise.
  return ui.features.includes('layerToolbarsFull')
    ? 'full'
    : ui.features.includes('noLayerToolbars')
      ? 'none'
      : 'minimal';
}

export const layerToolbarsSelector = (state: RootState): LayerToolbars =>
  layerToolbars(embedUiOf(state));

/** `embed=` flags as the `embed-ui=` list that shows the same. */
export function embedUiFromFlags(features: readonly string[]): string[] {
  const toolbars = features.includes('layerToolbarsFull')
    ? 'full'
    : features.includes('noLayerToolbars')
      ? 'none'
      : 'minimal';

  return [
    ...EMBED_OPTIONS.filter(
      (option) =>
        features.includes(embedFlag(option)) !== shownByDefault(option),
    ),
    ...(toolbars === 'none' ? [] : [LAYER_TOOLBARS_ITEMS[toolbars]]),
  ];
}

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
