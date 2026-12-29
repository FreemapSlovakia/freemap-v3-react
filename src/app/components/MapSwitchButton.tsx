import { isGalleryFilterEmpty } from '@app/url/mapContentParts.js';
import { noteMapMoved } from '@app/url/urlUpdating.js';
import { hasRole } from '@features/auth/model/types.js';
import { isCachedMapComplete } from '@features/cachedMaps/cachedTileMaps.js';
import { EVENTS_LAYER } from '@features/events/model/actions.js';
import { isFilterEmpty } from '@features/events/model/filter.js';
import { GALLERY_LAYER } from '@features/gallery/model/actions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { globeMinZoomSlack } from '@features/map/maplibre/zoom.js';
import {
  mapFitBbox,
  mapPresetToggle,
  mapRefocus,
  mapToggleLayer,
} from '@features/map/model/actions.js';
import { FEATURE_TECHNOLOGIES } from '@features/map/model/layerKind.js';
import { type MapPreset, presetItem } from '@features/map/model/mapPreset.js';
import { drawnMinZoom } from '@features/map/tileScale.js';
import { tileDensity } from '@features/map/zoomGrid.js';
import {
  installEntry,
  makeKnown,
} from '@features/mapLibrary/catalogActions.js';
import {
  prepareSearchTarget,
  type SearchTarget,
  searchAll,
} from '@features/mapLibrary/librarySearch.js';
import {
  integratedLayerDefsSelector,
  mapByIdSelector,
  mapEntryOf,
  overlayZIndexSelector,
  presetKindsSelector,
  switchCustomLayersSelector,
  switchPresetsSelector,
  userShortcutsSelector,
} from '@features/mapLibrary/model/selectors.js';
import { searchExtras } from '@features/mapLibrary/searchTargets.js';
import { useAvailableMatches } from '@features/mapLibrary/useAvailableMatches.js';
import { useMapSettingsMessages } from '@features/mapSettings/translations/useMapSettingsMessages.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { isPremium, premiumMapZoom } from '@features/premium/premium.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { Checkbox } from '@shared/components/Checkbox.js';
import { CountryFlag } from '@shared/components/CountryFlag.js';
import {
  CustomMapGlyph,
  customMapKind,
} from '@shared/components/CustomMapGlyph.js';
import { ExperimentalFunction } from '@shared/components/ExperimentalFunction.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { GlyphMarker } from '@shared/components/GlyphMarker.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { OfflineBadge } from '@shared/components/OfflineBadge.js';
import { Radio } from '@shared/components/Radio.js';
import { formatShortcut } from '@shared/components/ShortcutRecorder.js';
import { TruncatedText } from '@shared/components/TruncatedText.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useCanSaveSettings } from '@shared/hooks/useCanSaveSettings.js';
import { useDevicePixelRatio } from '@shared/hooks/useDevicePixelRatio.js';
import { useMenuHandler } from '@shared/hooks/useMenuHandler.js';
import { useRegionNames } from '@shared/hooks/useRegionNames.js';
import { layerLabel, layerName } from '@shared/layerName.js';
import {
  flaggedCountries,
  getCountriesBbox,
  getLayerBbox,
} from '@shared/mapDefinitions.js';
import { catalogIcon } from '@shared/mapLibrary/catalogMap.js';
import {
  coverageCountries,
  outsideBoxes,
} from '@shared/mapLibrary/coverage.js';
import { effectiveShortcut } from '@shared/mapLibrary/installed.js';
import { makeLabelComparator } from '@shared/stringUtils.js';
import { coversInBounds, useTileCoverages } from '@shared/tileCoverage.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { Shortcut } from '@shared/types/common.js';
import { afterPrefix } from '@shared/types/typeUtils.js';
import clsx from 'clsx';
import {
  type ChangeEvent,
  Fragment,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Button, ButtonGroup, Dropdown, Form } from 'react-bootstrap';
import {
  FaEllipsisV,
  FaFilter,
  FaGem,
  FaGlobeEurope,
  FaHistory,
  FaLayerGroup,
  FaPlus,
  FaRegMap,
  FaSearchLocation,
  FaSearchPlus,
} from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useMediaQuery } from 'react-responsive';
import type { Messages } from '@/translations/messagesInterface.js';
import { setActiveModal } from '../store/actions.js';

/** The filter a filtered layer's badge opens. */
const FILTER_MODALS: Record<
  string,
  'gallery-filter' | 'events-filter' | undefined
> = {
  [GALLERY_LAYER]: 'gallery-filter',
  [EVENTS_LAYER]: 'events-filter',
};

/**
 * A badge on a menu item, explained by the same tooltip the toolbar uses.
 *
 * One that acts carries `data-*` naming what to do rather than a handler: the
 * item is an anchor, so a real `<button>` inside it would not be valid markup,
 * and the item's own click handler reads them (see `handlePossibleBadgeClick`).
 */
function Badge({
  label,
  data,
  children,
}: {
  label: ReactNode;
  data?: Record<string, string | number | undefined>;
  children: ReactNode;
}) {
  return (
    <GlyphMarker
      hint={label}
      {...data}
      // Every `data-*` a badge carries is one `handlePossibleBadgeClick` acts on,
      // so carrying any of them makes it a control.
      cursor={data ? 'pointer' : undefined}
    >
      {children}
    </GlyphMarker>
  );
}

/** The most maps not installed that the filter lists. */
const availableLimit = 5;

/** A map's name in the menu; a built-in map has one once the messages are in. */
function mapMenuName(
  def: { type: string; name?: string; custom: boolean },
  m: Messages | undefined,
) {
  return def.custom ? layerLabel(def, m) : (layerName(def, m) ?? '…');
}

/**
 * The + on an available map; its own component, so the map-settings messages
 * load only once one is shown.
 */
function InstallBadge({ type }: { type: string }) {
  const msm = useMapSettingsMessages();

  return (
    <Badge label={msm?.install} data={{ 'data-install-type': type }}>
      <FaPlus />
    </Badge>
  );
}

function getKbdShortcut(shortcut?: Shortcut | null) {
  return shortcut && <kbd>{formatShortcut(shortcut)}</kbd>;
}

export function MapSwitchButton(): ReactElement {
  const m = useMessages();

  // A layer's min zoom hides it by the exact zoom.
  const exactZoom = useAppSelector((state) => state.map.zoom);

  // Tiles, and so whether they are premium here, go by the rounded one.
  const zoom = Math.round(exactZoom);

  const lat = useAppSelector((state) => state.map.lat);

  const lon = useAppSelector((state) => state.map.lon);

  const activeLayers = useAppSelector((state) => state.map.layers);

  // A filtered layer's badge: it shows less than there is.
  const pictureFilterIsActive = useAppSelector(
    (state) => !isGalleryFilterEmpty(state.gallerySettings.filter),
  );

  const eventFilterIsActive = useAppSelector(
    (state) => !isFilterEmpty(state.eventsSettings.filter),
  );

  const filterWarnings: Record<string, string | undefined> = {
    ...(pictureFilterIsActive && {
      [GALLERY_LAYER]: m?.mapLayers.photoFilterWarning,
    }),
    ...(eventFilterIsActive && {
      [EVENTS_LAYER]: m?.mapLayers.eventFilterWarning,
    }),
  };

  const canPreviewLayers = useAppSelector((state) =>
    hasRole(state.auth.user, 'layerPreview'),
  );

  const premium = useAppSelector((state) => isPremium(state.auth.user));

  // undefined when the user is already premium
  const becomePremium = useBecomePremium();

  const prm = usePremiumMessages();

  const dispatch = useDispatch();

  const {
    handleSelect: baseHandleSelect,
    menuShown,
    handleMenuToggle,
    closeMenu,
    extraHandler,
  } = useMenuHandler();

  const [chosenExpand, setExpand] = useState<false | 'more' | 'all'>(false);

  // An embed's own list is short and chosen: all of it, with no filter.
  const listedByEmbed = useAppSelector(
    (state) => window.fmEmbedded && state.main.embedMaps !== null,
  );

  const expand = listedByEmbed ? 'all' : chosenExpand;

  const [filter, setFilter] = useState('');

  const filterRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuShown) {
      setExpand(false);
      setFilter('');
    } else if (window.matchMedia('(pointer: fine)').matches) {
      // Not on touch: the keyboard would cover the menu it was opened to use.
      filterRef.current?.focus({ preventScroll: true });
    }
  }, [menuShown]);

  const handleFilterChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setFilter(e.currentTarget.value);
  }, []);

  const trimmedFilter = filter.trim();

  const regionNames = useRegionNames();

  const canSaveSettings = useCanSaveSettings();

  // An embedded map manages nobody's maps; offline, the manager is shut too.
  const available = useAvailableMatches(
    window.fmEmbedded || !canSaveSettings ? '' : filter,
    availableLimit,
  );

  // A click on an interactive badge inside a layer button / menu item acts on
  // the badge (open the layer's filter, zoom to the layer's coverage) instead of
  // toggling the layer; returns whether such a badge was hit, `'keep'` when the
  // menu stays open.
  const handlePossibleBadgeClick = useCallback(
    (e: SyntheticEvent<unknown, unknown>): boolean | 'keep' => {
      let x: unknown = e.target;

      while (x instanceof Element) {
        if (x === e.currentTarget) {
          break;
        }

        if (
          (x instanceof HTMLElement || x instanceof SVGElement) &&
          x.dataset['installType']
        ) {
          extraHandler.current?.(`install-${x.dataset['installType']}`);

          return 'keep';
        }

        if (
          (x instanceof HTMLElement || x instanceof SVGElement) &&
          x.dataset['filter']
        ) {
          const type = FILTER_MODALS[x.dataset['filter']];

          if (type) {
            dispatch(setActiveModal({ type }));
          }

          return true;
        }

        // A badge saying the layer cannot be seen here is a request to see
        // it, so it is switched on as well. Never off: the layer button is
        // what toggles.
        if (
          (x instanceof HTMLElement || x instanceof SVGElement) &&
          x.dataset['activateType']
        ) {
          dispatch(
            mapToggleLayer({ type: x.dataset['activateType'], enable: true }),
          );
        }

        if (
          (x instanceof HTMLElement || x instanceof SVGElement) &&
          x.dataset['focusBbox']
        ) {
          const bbox = x.dataset['focusBbox'].split(',').map(Number) as [
            number,
            number,
            number,
            number,
          ];

          const maxZoom = x.dataset['focusMaxZoom'];

          const minZoom = x.dataset['focusMinZoom'];

          noteMapMoved();

          dispatch(
            mapFitBbox({
              bbox,
              maxZoom: maxZoom ? Number(maxZoom) : undefined,
              minZoom: minZoom ? Number(minZoom) : undefined,
            }),
          );

          return true;
        }

        if (
          (x instanceof HTMLElement || x instanceof SVGElement) &&
          x.dataset['refocusZoom']
        ) {
          noteMapMoved();

          dispatch(mapRefocus({ zoom: Number(x.dataset['refocusZoom']) }));

          return true;
        }

        x = x.parentNode;
      }

      return false;
    },
    [dispatch, extraHandler],
  );

  const handleSelect = useCallback(
    (selection: string | null, e: SyntheticEvent<unknown>) => {
      const hit = selection === null || handlePossibleBadgeClick(e);

      if (hit) {
        e.preventDefault();

        if (hit !== 'keep') {
          closeMenu();
        }

        return;
      }

      baseHandleSelect(selection, e);
    },
    [baseHandleSelect, closeMenu, handlePossibleBadgeClick],
  );

  const handleLayerButtonClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (handlePossibleBadgeClick(e)) {
        return;
      }

      const { type } = e.currentTarget.dataset;

      if (type) {
        dispatch(mapToggleLayer({ type }));
      }
    },
    [dispatch, handlePossibleBadgeClick],
  );

  const wideScreen = useMediaQuery({ query: '(min-width: 576px)' });

  const [buttonGroup, setButtonGroup] = useState<HTMLDivElement | null>(null);

  // The toolbar's width with its map buttons, kept from when they were last
  // shown, and the widest it may be: the whole bottom bar.
  const [fullWidth, setFullWidth] = useState<number>();

  const [roomWidth, setRoomWidth] = useState(Number.POSITIVE_INFINITY);

  // All map buttons or none, as on a narrow screen: never some, which would
  // overrule the user's choice of what is in the toolbar.
  const isWide =
    wideScreen && (fullWidth === undefined || fullWidth <= roomWidth);

  useEffect(() => {
    const toolbar = buttonGroup?.closest<HTMLElement>('.fm-toolbar');

    // toolbar < scroller < its box in the bottom bar < the bar
    const bar = toolbar?.parentElement?.parentElement?.parentElement;

    if (!toolbar || !bar) {
      return;
    }

    const measure = () => {
      setRoomWidth(bar.clientWidth);

      if (isWide) {
        const style = getComputedStyle(toolbar);

        setFullWidth(
          toolbar.offsetWidth +
            Number.parseFloat(style.marginLeft) +
            Number.parseFloat(style.marginRight),
        );
      }
    };

    const observer = new ResizeObserver(measure);

    observer.observe(bar);

    observer.observe(toolbar);

    return () => {
      observer.disconnect();
    };
  }, [buttonGroup, isWide]);

  const layersSettings = useAppSelector((state) => state.map.layersSettings);

  const takenShortcuts = useAppSelector(userShortcutsSelector);

  const integratedLayerDefs = useAppSelector(integratedLayerDefsSelector);

  const mapById = useAppSelector(mapByIdSelector);

  const overlayZIndex = useAppSelector(overlayZIndexSelector);

  const customLayerDefs = useAppSelector(switchCustomLayersSelector);

  const presets = useAppSelector(switchPresetsSelector);

  const presetKinds = useAppSelector(presetKindsSelector);

  const language = useAppSelector((state) => state.l10n.language);

  const cachedMaps = useAppSelector((state) => state.map.cachedMaps);

  const countries = useAppSelector((state) => state.map.countries);

  const countriesSet = countries && new Set(countries);

  const featureScale = useAppSelector((state) => state.map.featureScale);

  const globe = useAppSelector((state) => state.map.globe);

  const pixelExact = useAppSelector((state) => state.map.pixelExact);

  const dpr = useDevicePixelRatio();

  const effectiveDpr = tileDensity(pixelExact, dpr);

  const rasterSlack = globeMinZoomSlack(globe, pixelExact, dpr);

  // Base maps: the built-in ones in the registry's order, the user's own by
  // name, each kind among itself. Overlays: as they stack, top first.
  const byName = makeLabelComparator(language);

  const stackPlace = (def: { type: string; layer: 'base' | 'overlay' }) =>
    def.layer === 'base'
      ? Number.NEGATIVE_INFINITY
      : -(overlayZIndex[def.type] ?? 0);

  const layerDefs = [
    // Installed or on, and listed once its body has loaded.
    ...integratedLayerDefs.map((def) => ({
      ...def,
      custom: false as const,
      cached: false,
    })),
    ...customLayerDefs.map((def) => ({
      ...def,
      custom: true as const,
      cached: false,
    })),
    ...cachedMaps
      .filter(isCachedMapComplete)
      .sort((a, b) => byName(a.name || undefined, b.name || undefined))
      .map((cm) => ({ ...cm, custom: true as const, cached: true })),
  ]
    .map((def) => ({
      scaleWithDpi: false,
      ...def,
      minZoom: drawnMinZoom(def, featureScale, effectiveDpr),
    }))
    .map((def) => ({
      ...def,
      countryOk:
        !countriesSet ||
        def.custom ||
        (coverageCountries(def)?.some((c) => countriesSet.has(c)) ?? true),
      // On the globe, raster maps draw from a bit lower.
      zoomOk:
        // Not the whole world's (0): a globe turned to a pole goes under it.
        !def.minZoom ||
        exactZoom >=
          def.minZoom -
            (def.technology === 'maplibre' ||
            def.technology === 'color' ||
            FEATURE_TECHNOLOGIES.has(def.technology)
              ? 0
              : rasterSlack),
    }));

  const bounds = useAppSelector((state) => state.map.bounds);

  // The premium detail of a map that is on, where the zoom reaches it.
  const premiumDetailOf = (def: (typeof layerDefs)[number]) =>
    !def.custom &&
    'detail' in def &&
    def.detail?.premiumFromZoom !== undefined &&
    activeLayers.includes(def.type) &&
    zoom >= premiumMapZoom(def.detail.premiumFromZoom, def.scaleWithDpi)
      ? def.detail
      : undefined;

  const detailCoverages = useTileCoverages(
    layerDefs.flatMap((def) => premiumDetailOf(def)?.coverageUrl ?? []),
  );

  /** Whether the view has the map's premium detail, drawn where it has data only. */
  const showsPremiumDetail = (def: (typeof layerDefs)[number]) => {
    const coverageUrl = premiumDetailOf(def)?.coverageUrl;

    const coverage = coverageUrl && detailCoverages.get(coverageUrl);

    if (!coverage || !bounds) {
      return false;
    }

    const covers = coversInBounds(coverage, bounds, zoom);

    return covers.has('full') || covers.has('partial');
  };

  const isPremiumHere = (def: (typeof layerDefs)[number]) =>
    !def.custom &&
    ((def.premiumFromZoom !== undefined &&
      zoom >= premiumMapZoom(def.premiumFromZoom, def.scaleWithDpi)) ||
      showsPremiumDetail(def));

  type Entry =
    | { def: (typeof layerDefs)[number]; preset?: undefined }
    | { preset: MapPreset; layer: 'base' | 'overlay' };

  const kindOf = (entry: Entry) =>
    entry.preset ? entry.layer : entry.def.layer;

  // Built-in base maps, then the user's own maps and presets by name, then
  // offline maps; overlays as they stack.
  const rank = (entry: Entry) =>
    entry.preset ? 1 : !entry.def.custom ? 0 : entry.def.cached ? 2 : 1;

  const entries: Entry[] = [
    ...layerDefs.map((def): Entry => ({ def })),
    ...presets.map(
      (preset): Entry => ({
        preset,
        layer: presetKinds[preset.id] ?? 'overlay',
      }),
    ),
  ].sort((a, b) => {
    const place = (entry: Entry) =>
      entry.preset
        ? stackPlace({ type: presetItem(entry.preset.id), layer: entry.layer })
        : stackPlace(entry.def);

    if (kindOf(a) === 'overlay' || kindOf(b) === 'overlay') {
      return place(a) - place(b);
    }

    const ownName = (entry: Entry) =>
      (entry.preset ? entry.preset.name : layerLabel(entry.def, m)) ||
      undefined;

    return (
      rank(a) - rank(b) || (rank(a) === 1 ? byName(ownName(a), ownName(b)) : 0)
    );
  });

  const availableMatch = (type: string | undefined) =>
    type === undefined
      ? undefined
      : available.matches.find(({ entry }) => entry.type === type);

  extraHandler.current = (eventKey: string) => {
    const toSwitch = availableMatch(afterPrefix(eventKey, 'available-'));

    const toInstall = availableMatch(afterPrefix(eventKey, 'install-'));

    if (toSwitch) {
      const { entry, on } = toSwitch;

      makeKnown(dispatch, entry);

      const base = entry.layer === 'base';

      if (base) {
        closeMenu();
      }

      // One switched on here stays here until its body loads; a click then
      // switches an overlay off again.
      dispatch(mapToggleLayer({ type: entry.type, enable: base || !on }));
    } else if (toInstall) {
      installEntry(dispatch, toInstall.entry);

      trackMatomo(['trackEvent', 'Map', 'menuInstall', toInstall.entry.type]);
    } else if (eventKey === 'manager-search') {
      closeMenu();

      dispatch(setActiveModal({ type: 'map-manager', query: filter }));

      trackMatomo(['trackEvent', 'Map', 'menuAllMatches']);
    } else if (eventKey === 'show-all') {
      setExpand('all');
    } else if (eventKey === 'show-more') {
      setExpand('more');
    } else if (eventKey.startsWith('preset-')) {
      const id = eventKey.slice(7);

      // As with maps: a base map ends the choice, an overlay stacks.
      if (presetKinds[id] === 'base') {
        closeMenu();
      }

      dispatch(mapPresetToggle({ id }));
    } else if (eventKey.startsWith('layer-')) {
      const type = eventKey.slice(6);

      // Base layers are mutually exclusive, so picking one is the end of the
      // choice and the menu closes; overlays stack, so it stays open.
      if (layerDefs.find((def) => def.type === type)?.layer === 'base') {
        closeMenu();
      }

      dispatch(mapToggleLayer({ type }));
    } else {
      return false;
    }

    return true;
  };

  // The extent to zoom to when a layer's tiles aren't in the current view, or
  // undefined when they are. Layers whose countries tell their coverage use
  // the border-accurate `countryOk`; the rest (cached maps' `bounds`, a catalog
  // map's `bbox`) test whether the map centre sits outside their extent.
  const getOutOfCoverageBbox = (
    def: (typeof layerDefs)[number],
  ): [number, number, number, number] | undefined => {
    if (!def.custom && coverageCountries(def)) {
      return def.countryOk
        ? undefined
        : (def.bbox ?? getCountriesBbox(def.countries));
    }

    const box = getLayerBbox(def);

    // Away from every part, the target is the largest, `box`.
    return box && outsideBoxes(def.bboxes ?? [box], lon, lat) ? box : undefined;
  };

  /** Both warnings in one line, or nothing while the messages are loading. */
  const findLabel = (minZoom: number) =>
    m &&
    `${m.mapLayers.minZoomWarning(minZoom)} · ${m.mapLayers.outsideViewWarning}`;

  /**
   * A layer's countries. They stay beside the name rather than joining the
   * badges: they are what tells two layers of the same name apart.
   */
  function countryFlags(def: (typeof layerDefs)[number]) {
    return (
      !def.custom &&
      flaggedCountries(def)?.map((country) => (
        <CountryFlag key={country} country={country} />
      ))
    );
  }

  function commonBadges(
    def: (typeof layerDefs)[number],
    place: 'menu' | 'toolbar' | 'tooltip',
  ) {
    const premiumHere = isPremiumHere(def);

    return (
      <>
        {/* Quiet only where it repeats down the menu; on a tooltip it is the
            only gem there, and dimmed it would be the hardest to read. */}
        {(place === 'menu' || (place === 'tooltip' && premium)) &&
          premiumHere && (
            <PremiumGem
              capture
              nested
              quiet={place === 'menu'}
              hint={prm?.higherResolutionTiles}
            />
          )}

        {place !== 'toolbar' && !def.custom && def.superseededBy && (
          <Badge label={m?.mapLayers.legacy}>
            <FaHistory />
          </Badge>
        )}

        {place !== 'toolbar' && !def.custom && def.experimental && (
          <ExperimentalFunction />
        )}

        {place === 'menu' &&
          (() => {
            const box = getOutOfCoverageBbox(def);

            // Away from the layer either way: the fit carries the zoom it needs,
            // so both are one thing to put right and so one badge.
            if (box) {
              return (
                <Badge
                  label={
                    def.zoomOk
                      ? m?.mapLayers.outsideViewWarning
                      : findLabel(def.minZoom!)
                  }
                  data={{
                    'data-activate-type': def.type,
                    'data-focus-bbox': box.join(','),
                    'data-focus-max-zoom':
                      'maxNativeZoom' in def ? def.maxNativeZoom : undefined,
                    'data-focus-min-zoom': def.minZoom,
                  }}
                >
                  {def.zoomOk ? <FaGlobeEurope /> : <FaSearchLocation />}
                </Badge>
              );
            }

            return def.zoomOk ? null : (
              <Badge
                label={m?.mapLayers.minZoomWarning(def.minZoom!)}
                data={{
                  'data-activate-type': def.type,
                  'data-refocus-zoom': def.minZoom,
                }}
              >
                <FaSearchPlus />
              </Badge>
            );
          })()}

        {place !== 'tooltip' && Object.hasOwn(filterWarnings, def.type) && (
          <Badge
            label={filterWarnings[def.type]}
            data={{ 'data-filter': def.type }}
          >
            <FaFilter />
          </Badge>
        )}

        {/* The shortcut sits at the row's edge the way a menu writes it. */}
        {place !== 'toolbar' &&
          getKbdShortcut(
            effectiveShortcut(layersSettings, def, takenShortcuts),
          )}

        {/* All but a downloaded map or a colour draw nothing offline.
            Outermost, so a transient badge doesn't shift the shortcut's column. */}
        {place !== 'toolbar' && !def.cached && def.technology !== 'color' && (
          <OfflineBadge hint={m?.mapLayers.offlineWarning} />
        )}
      </>
    );
  }

  const isOnMap = (type: string) => activeLayers.includes(type);

  const nameOf = (def: { type: string; name?: string; custom: boolean }) =>
    mapMenuName(def, m);

  // Found as the available maps below are. Built only while filtering, from
  // every map the menu knows, so neither a pan nor a layer switch redoes it.
  const filtering = trimmedFilter !== '';

  const searchTargets = useMemo((): [string, SearchTarget][] => {
    if (!filtering) {
      return [];
    }

    const target = (
      def: { type: string; name?: string; custom: boolean },
      extras: { countries?: string[]; category?: string },
    ): [string, SearchTarget] => [
      def.type,
      prepareSearchTarget(
        mapMenuName(def, m),
        searchExtras(m, regionNames, { type: def.type, ...extras }),
      ),
    ];

    return [
      ...integratedLayerDefs.map((def) =>
        target({ ...def, custom: false }, def),
      ),
      ...customLayerDefs.map((def) => target({ ...def, custom: true }, def)),
      // An offline map is found by the category of the map it came from.
      ...cachedMaps
        .filter(isCachedMapComplete)
        .map((cm) =>
          target(
            { ...cm, custom: true },
            { category: mapEntryOf(mapById[cm.sourceType])?.category },
          ),
        ),
      ...presets.map((preset): [string, SearchTarget] => [
        `preset-${preset.id}`,
        prepareSearchTarget(preset.name, []),
      ]),
    ];
  }, [
    filtering,
    integratedLayerDefs,
    customLayerDefs,
    cachedMaps,
    presets,
    mapById,
    m,
    regionNames,
  ]);

  // Apart from the targets, so a keystroke only searches.
  const filterMatches = useMemo(
    () =>
      filtering
        ? new Set(
            searchAll(searchTargets, ([, target]) => target, filter).map(
              ([key]) => key,
            ),
          )
        : undefined,
    [filtering, searchTargets, filter],
  );

  /** Whether a layer or preset is listed at the menu's filter and expand level. */
  const isListed = (
    key: string,
    on: boolean,
    {
      showInMenu,
      showInToolbar,
    }: { showInMenu: boolean; showInToolbar: boolean },
  ) =>
    filterMatches
      ? filterMatches.has(key)
      : expand === 'all' ||
        on ||
        (expand === false && !isWide ? showInToolbar : showInMenu);

  const menuName = (name: string) => <TruncatedText>{name}</TruncatedText>;

  function layersMemuItems(layer: 'base' | 'overlay') {
    return entries
      .filter((entry) => kindOf(entry) === layer)
      .map((entry) => {
        if (entry.preset) {
          return presetMenuItem(entry.preset, layer);
        }

        const { def } = entry;

        if (!canPreviewLayers && !def.custom && def.layerPreview) {
          return null;
        }

        const { type } = def;

        const showInMenu =
          layersSettings[type]?.showInMenu ??
          (def.custom || Boolean(def.defaultInMenu));

        const showInToolbar =
          layersSettings[type]?.showInToolbar ??
          (!def.custom && Boolean(def.defaultInToolbar));

        if (
          !isListed(type, isOnMap(type), {
            showInMenu,
            showInToolbar,
          })
        ) {
          return null;
        }

        const active = isOnMap(def.type);

        return (
          <Dropdown.Item
            key={type}
            href={`#layers=${type}`}
            eventKey={`layer-${type}`}
            active={active}
            // A long press for the name's tooltip would start dragging the link.
            draggable={false}
          >
            {/* base layers are mutually exclusive (radio), overlays stack
                  (checkbox) */}
            {def.layer === 'base' ? (
              <Radio value={active} />
            ) : (
              <Checkbox value={active} />
            )}

            {def.custom ? (
              <CustomMapGlyph spec={def.iconSpec} kind={customMapKind(def)} />
            ) : (
              def.icon
            )}

            {menuName(nameOf(def))}

            {countryFlags(def)}

            <MenuGutter>{commonBadges(def, 'menu')}</MenuGutter>
          </Dropdown.Item>
        );
      });
  }

  function presetMenuItem(
    { id, name, iconSpec }: MapPreset,
    layer: 'base' | 'overlay',
  ) {
    const active = activeLayers.includes(presetItem(id));

    return isListed(`preset-${id}`, active, {
      showInMenu: layersSettings[id]?.showInMenu ?? true,
      showInToolbar: Boolean(layersSettings[id]?.showInToolbar),
    }) ? (
      <Dropdown.Item
        key={`preset-${id}`}
        as="button"
        eventKey={`preset-${id}`}
        active={active}
      >
        {layer === 'base' ? (
          <Radio value={active} />
        ) : (
          <Checkbox value={active} />
        )}

        <CustomMapGlyph spec={iconSpec} kind="preset" />

        {menuName(name)}

        <MenuGutter>{getKbdShortcut(layersSettings[id]?.shortcut)}</MenuGutter>
      </Dropdown.Item>
    ) : null;
  }

  function presetButton(preset: MapPreset) {
    const { id } = preset;

    const active = activeLayers.includes(presetItem(id));

    if (!active && !layersSettings[id]?.showInToolbar) {
      return null;
    }

    return (
      <LongPressTooltip
        key={`preset-${id}`}
        label={
          <span className="d-inline-flex flex-wrap align-items-center gap-1">
            {preset.name}

            {getKbdShortcut(layersSettings[id]?.shortcut)}
          </span>
        }
      >
        {({ props }) => (
          <Button
            variant="secondary"
            active={active}
            onClick={() => dispatch(mapPresetToggle({ id }))}
            {...props}
            className={clsx(
              !layersSettings[id]?.showInToolbar && 'fm-only-while-on',
            )}
          >
            <CustomMapGlyph spec={preset.iconSpec} kind="preset" />
          </Button>
        )}
      </LongPressTooltip>
    );
  }

  const baseItems = layersMemuItems('base');

  const baseHasItems = baseItems.some(Boolean);

  const overlayItems = layersMemuItems('overlay');

  const overlayHasItems = overlayItems.some(Boolean);

  function toolbarButton(entry: Entry) {
    if (entry.preset) {
      return presetButton(entry.preset);
    }

    const { def } = entry;

    const { type } = def;

    const showInToolbar =
      layersSettings[def.type]?.showInToolbar ??
      (!def.custom && Boolean(def.defaultInToolbar));

    if (!isOnMap(def.type) && !showInToolbar) {
      return null;
    }

    // Warnings only while on: an off layer shows nothing to be wrong about.
    // The menu warns either way.
    const active = isOnMap(def.type);

    // Accessories are buttons joined to the layer button, each with its
    // own fix-up action, so clicking the layer button itself only toggles
    // the layer.
    const accessories: {
      key: string;
      icon: ReactElement;
      tooltip: ReactNode;
      onClick: (e: MouseEvent<HTMLButtonElement>) => void;
    }[] = [];

    // a layer whose tiles aren't in view gets a button that zooms to its
    // coverage, at the zoom the layer needs when that is further in than
    // the extent would fit
    const outOfCoverageBbox = active && getOutOfCoverageBbox(def);

    if (outOfCoverageBbox) {
      accessories.push({
        key: 'coverage',
        icon: def.zoomOk ? (
          <FaGlobeEurope className="text-warning" />
        ) : (
          <FaSearchLocation className="text-warning" />
        ),
        tooltip: def.zoomOk
          ? m?.mapLayers.outsideViewWarning
          : findLabel(def.minZoom!),
        onClick: () => {
          noteMapMoved();

          dispatch(
            mapFitBbox({
              bbox: outOfCoverageBbox,
              maxZoom: 'maxNativeZoom' in def ? def.maxNativeZoom : undefined,
              minZoom: def.minZoom,
            }),
          );
        },
      });
    } else if (active && !def.zoomOk) {
      accessories.push({
        key: 'zoom',
        icon: <FaSearchPlus className="text-warning" />,
        tooltip: m?.mapLayers.minZoomWarning(def.minZoom!),
        onClick: () => {
          noteMapMoved();

          dispatch(mapRefocus({ zoom: def.minZoom }));
        },
      });
    }

    if (active && becomePremium && isPremiumHere(def)) {
      accessories.push({
        key: 'premium',
        icon: <FaGem className="text-warning" />,
        tooltip: (
          <>
            <Text m={prm} k="higherResolutionTiles" />{' '}
            <Text m={prm} k="clickToActivate" />
          </>
        ),
        onClick: (e) => becomePremium(e),
      });
    }

    const joined = accessories.length > 0;

    return (
      <Fragment key={type}>
        <LongPressTooltip
          label={
            <span className="d-inline-flex flex-wrap align-items-center gap-1">
              {nameOf(def)}

              {countryFlags(def)}

              {commonBadges(def, 'tooltip')}
            </span>
          }
        >
          {({ props }) => (
            <Button
              variant="secondary"
              data-type={type}
              active={active}
              onClick={handleLayerButtonClick}
              {...props}
              className={clsx(
                // A crowded toolbar shrinks its buttons; the badge would
                // then wrap under the icon.
                'text-nowrap',
                joined && 'pe-1 border-end-0 fm-btn-joined',
                !showInToolbar && 'fm-only-while-on',
              )}
            >
              {def.custom ? (
                <CustomMapGlyph spec={def.iconSpec} kind={customMapKind(def)} />
              ) : (
                def.icon
              )}

              {active && commonBadges(def, 'toolbar')}
            </Button>
          )}
        </LongPressTooltip>

        {accessories.map((acc, i) => (
          <LongPressTooltip key={acc.key} label={acc.tooltip}>
            {({ props }) => (
              <Button
                variant="secondary"
                active={active}
                onClick={acc.onClick}
                {...props}
                className={clsx(
                  'fm-btn-joined border-start-0',
                  i === accessories.length - 1 ? 'ps-1' : 'px-1 border-end-0',
                )}
              >
                {acc.icon}
              </Button>
            )}
          </LongPressTooltip>
        ))}
      </Fragment>
    );
  }

  const toolbarButtons = (isWide ? entries : []).flatMap((entry) => {
    const button = toolbarButton(entry);

    return button ? [{ kind: kindOf(entry), button }] : [];
  });

  // An embed's own list all on the toolbar leaves the menu nothing to add.
  const menuOffered = !listedByEmbed || toolbarButtons.length < entries.length;

  // Seams set base maps, overlays and the menu apart; overlays sort last.
  const seam = (key: string) => (
    <span key={key} className="btn btn-secondary fm-seam" />
  );

  return (
    <>
      {isWide && (
        <div className="px-1">
          <Text k="mapLayers.switch" />
        </div>
      )}

      <ButtonGroup ref={setButtonGroup}>
        {toolbarButtons.flatMap(({ kind, button }, i) =>
          i > 0 && kind === 'overlay' && toolbarButtons[i - 1].kind === 'base'
            ? [seam('seam-overlays'), button]
            : [button],
        )}

        {toolbarButtons.length > 0 && menuOffered && seam('seam-menu')}

        {/* Left out rather than hidden, so the last button rounds its corner. */}
        {menuOffered && (
          <Dropdown
            show={menuShown}
            drop="up-centered"
            onSelect={handleSelect}
            autoClose="outside"
            onToggle={handleMenuToggle}
            as={ButtonGroup}
          >
            <Dropdown.Toggle
              title={m?.mapLayers.layers}
              bsPrefix="fm-dropdown-toggle-nocaret"
              className="text-nowrap"
              variant={isWide ? 'secondary' : 'primary'}
            >
              {isWide ? <FaEllipsisV /> : <FaRegMap />}
            </Dropdown.Toggle>

            <FmDropdownMenu>
              {baseItems}

              {(!trimmedFilter || baseHasItems) && overlayHasItems && (
                <Dropdown.Divider />
              )}

              {overlayItems}

              {available.matches.length > 0 && (
                <>
                  {(baseHasItems || overlayHasItems) && <Dropdown.Divider />}

                  <Dropdown.Header>
                    <Text k="mapLayers.availableMaps" />
                  </Dropdown.Header>

                  {available.matches.map(({ entry, name, on, installed }) => (
                    <Dropdown.Item
                      key={entry.type}
                      as="button"
                      eventKey={`available-${entry.type}`}
                      active={on}
                    >
                      {entry.layer === 'base' ? (
                        <Radio value={on} />
                      ) : (
                        <Checkbox value={on} />
                      )}

                      {entry.index
                        ? entry.index.icon
                        : catalogIcon(entry.map ?? entry)}

                      {menuName(name)}

                      {flaggedCountries(entry)?.map((country) => (
                        <CountryFlag key={country} country={country} />
                      ))}

                      {(entry.index?.superseededBy || !installed) && (
                        <MenuGutter>
                          {entry.index?.superseededBy && (
                            <Badge label={m?.mapLayers.legacy}>
                              <FaHistory />
                            </Badge>
                          )}

                          {!installed && <InstallBadge type={entry.type} />}
                        </MenuGutter>
                      )}
                    </Dropdown.Item>
                  ))}

                  {available.total > available.matches.length && (
                    <Dropdown.Item as="button" eventKey="manager-search">
                      <FaLayerGroup />
                      <MenuLabel>
                        <Text k="mapLayers.allMatchesInManager" />
                      </MenuLabel>
                    </Dropdown.Item>
                  )}
                </>
              )}

              {trimmedFilter &&
                !baseHasItems &&
                !overlayHasItems &&
                available.matches.length === 0 && (
                  <Dropdown.ItemText className="text-muted text-center">
                    <Text k="mapLayers.noMapsFound" />
                  </Dropdown.ItemText>
                )}

              {!listedByEmbed && <Dropdown.Divider />}

              {!trimmedFilter &&
                (expand === false || expand === 'more') &&
                (!isWide && expand === false ? (
                  <Dropdown.Item
                    as="button"
                    eventKey="show-more"
                    className="mb-2"
                  >
                    <MenuLabel>
                      <Text k="mapLayers.showMore" />
                    </MenuLabel>
                  </Dropdown.Item>
                ) : (
                  <Dropdown.Item
                    as="button"
                    eventKey="show-all"
                    className="mb-2"
                  >
                    <MenuLabel>
                      <Text k="mapLayers.showAll" />
                    </MenuLabel>
                  </Dropdown.Item>
                ))}

              {!listedByEmbed && (
                <div className="px-2 pb-1">
                  <Form.Control
                    ref={filterRef}
                    type="search"
                    size="sm"
                    placeholder={m?.mapLayers.filterMaps}
                    value={filter}
                    onChange={handleFilterChange}
                  />
                </div>
              )}
            </FmDropdownMenu>
          </Dropdown>
        )}
      </ButtonGroup>
    </>
  );
}
