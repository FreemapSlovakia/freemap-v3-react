import type { RootState } from '@app/store/store.js';
import { drawnEnvelope } from '@features/cachedMaps/sourceLayer.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  drawnTypesSelector,
  integratedLayerDefMapSelector,
  integratedLayerDefsSelector,
  namedLayerDefsSelector,
  resolvedCustomLayersSelector,
} from '@features/mapLibrary/model/selectors.js';
import { legTransports } from '@features/routePlanner/model/legTransports.js';
import {
  toastsSetPinned,
  toastsStopTimeout,
} from '@features/toasts/model/actions.js';
import { LinkButton } from '@shared/components/LinkButton.js';
import { SONNY_ATTR } from '@shared/elevationSources.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { regionName, useRegionNames } from '@shared/hooks/useRegionNames.js';
import { cachedMapSource } from '@shared/mapLibrary/exportedLayer.js';
import {
  licenseAttributions,
  resolveTileCodes,
  useTileAttribution,
} from '@shared/tileAttribution.js';
import { useTerrainLicenses, useTileLicenses } from '@shared/tileLicenses.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import { Fragment, type ReactElement, useMemo, useState } from 'react';
import { Spinner } from 'react-bootstrap';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import type { Messages } from '@/translations/messagesInterface.js';
import { useTileZoom } from '../hooks/useTileZoom.js';
import {
  type AttributionDef,
  FIXTHEMAP_ATTR,
  type IsTileLayerDef,
  OSM_DATA_ATTR,
  OSRM_ROUTING_ATTR,
  RETIRED_SOURCE_LAYERS,
  reportsTileCodes,
  type TileDetailDef,
} from '../mapDefinitions.js';
import {
  coverageFailing,
  coversInBounds,
  useTileCoverages,
} from '../tileCoverage.js';

type Props = { unknown: string };

// The no-break space keeps the dot on the credit it follows.
const SEPARATOR = '\u00a0· ';

/**
 * Maps the `state.map.countries` tri-state to the country filter that
 * {@link useCategorizedAttribution} expects: not yet loaded (`undefined`) → `[]`
 * to hide country-specific providers until coverage is known, error (`null`) →
 * `undefined` to show all providers, loaded → the country list itself.
 */
export function toAttributionCountries(
  countriesState: string[] | null | undefined,
): string[] | undefined {
  return countriesState === undefined
    ? []
    : countriesState === null
      ? undefined
      : countriesState;
}

/**
 * Tells whether an attribution applies to the covered `countries`: a
 * country-specific source needs its country in the list, a global one always
 * applies. An `undefined` country list means "unknown", so everything shows.
 */
export function coversCountries(
  def: AttributionDef,
  countries: string[] | undefined,
): boolean {
  return !countries || !def.country || countries.includes(def.country);
}

/** Whether the map's credit is still unknown, as while a reload loads what decides it. */
export function useAttributionPending(): boolean {
  const layers = useAppSelector(drawnTypesSelector);

  const countriesState = useAppSelector((state) => state.map.countries);

  return useCategorizedAttribution(
    layers,
    toAttributionCountries(countriesState),
    true,
    true,
    true,
    countriesState === undefined,
  ).pending;
}

// Up to this many terrain models are listed inline; more collapse into a count.
const INLINE_TERRAIN_MAX = 3;

export function Attribution({ unknown }: Props): ReactElement {
  const layers = useAppSelector(drawnTypesSelector);

  const countriesState = useAppSelector((state) => state.map.countries);

  const { categorized, esriAttribution, pending } = useCategorizedAttribution(
    layers,
    toAttributionCountries(countriesState),
    true,
    true,
    true,
    countriesState === undefined,
  );

  const m = useMessages();

  const regionNames = useRegionNames();

  const [terrainExpanded, setTerrainExpanded] = useState(false);

  const pinned = useAppSelector(
    (state) => state.toasts.toasts['attribution']?.pinned ?? false,
  );

  // A toast raised again unpinned starts collapsed: expanding is what pins it.
  const expanded = terrainExpanded && pinned;

  const dispatch = useDispatch();

  // Not a credit that would change or vanish a moment later, as on a reload.
  if (pending) {
    return <Spinner animation="border" size="sm" />;
  }

  if (categorized.length === 0) {
    return <div>{unknown}</div>;
  }

  const countryName = (country: string | undefined) =>
    country ? regionName(regionNames, country) : '';

  // Sorted rather than in the order tiles arrive, so a loading tile adds a
  // credit in place instead of reshuffling the list.
  const byName = (a: AttributionDef, b: AttributionDef) =>
    countryName(a.country).localeCompare(countryName(b.country)) ||
    creditName(a, m).localeCompare(creditName(b, m));

  const esri = esriAttribution.map((a) => SEPARATOR + a).join('');

  return (
    <ul className="m-0 ps-3">
      {categorized.map(({ type, attributions }) => {
        const terrain = attributions.filter((a) => a.dataset).toSorted(byName);

        const collapsed = terrain.length > INLINE_TERRAIN_MAX;

        const shown = collapsed
          ? attributions.filter((a) => !a.dataset)
          : [...attributions.filter((a) => !a.dataset), ...terrain];

        return (
          <li key={type}>
            <Text k={`mapLayers.type.${type}`} />{' '}
            <CreditNames attributions={shown} />
            {collapsed && (
              <>
                {shown.length > 0 && SEPARATOR}
                <LinkButton
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => {
                    if (!expanded) {
                      // a finger has no hover to hold the toast open while reading
                      dispatch(
                        toastsSetPinned({ id: 'attribution', pinned: true }),
                      );

                      dispatch(toastsStopTimeout('attribution'));
                    }

                    setTerrainExpanded(!expanded);
                  }}
                >
                  <Text k="mapLayers.terrainModels" /> ({terrain.length}){' '}
                  {expanded ? <FaChevronUp /> : <FaChevronDown />}
                </LinkButton>
              </>
            )}
            {esri}
            {/* TODO a dataset of a territory the coverage doesn't list lands in the unlabelled global group */}
            {collapsed && expanded && (
              <ul className="ps-3">
                {Object.entries(
                  Object.groupBy(terrain, (a) => a.country ?? ''),
                ).map(([country, defs]) => (
                  <li key={country}>
                    {country && <>{countryName(country)}: </>}
                    <CreditNames attributions={defs ?? []} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Whether a standing result was answered by `api`. A multimodal route is asked
 * of both routers leg by leg, so both can be true at once. The free tier ignores
 * the per-leg overrides, which this doesn't model: crediting a router that
 * didn't answer is the lesser error, dropping one that did is the licence
 * breach.
 */
function answeredBy(
  routePlanner: RootState['routePlanner'],
  api: 'gh' | 'osrm',
): boolean {
  const { alternatives, isochrones, mode, points, transportType } =
    routePlanner;

  if (alternatives.length === 0 && !isochrones?.length) {
    return false;
  }

  // Only an ordered route is planned leg by leg; every other mode — and a
  // result with no legs to read, an isochrone above all — goes by the default.
  const legs = mode === 'route' ? legTransports(points, transportType) : [];

  return (legs.length > 0 ? legs : [transportType]).some(
    (transport) => transportTypeDefs[transport]?.api === api,
  );
}

/**
 * The credits a standing route or isochrone earns.
 *
 * The data it is derived from: both routers read OSM, so the line on screen is
 * OSM-derived whatever is drawn under it — over an aerial layer nothing else
 * would credit it — and GraphHopper's graph is weighted by Sonny's terrain
 * model, so that shapes every route it returns, not only the profiles that
 * display its values. Either may already be credited by a layer; {@link
 * categorize} drops the duplicate.
 *
 * `routing` is left to the service that answered, and only OSRM is somebody
 * else's to name — the GraphHopper behind it is ours to run.
 *
 * Selected as two booleans and assembled here: a selector returning a fresh
 * array would compare unequal on every store change.
 */
export function useRoutingAttributions(): AttributionDef[] {
  const graphhopper = useAppSelector((state) =>
    answeredBy(state.routePlanner, 'gh'),
  );

  const osrm = useAppSelector((state) =>
    answeredBy(state.routePlanner, 'osrm'),
  );

  return useMemo(
    () =>
      graphhopper || osrm
        ? [
            OSM_DATA_ATTR,
            ...(graphhopper ? [SONNY_ATTR] : []),
            ...(osrm ? [OSRM_ROUTING_ATTR] : []),
          ]
        : [],
    [graphhopper, osrm],
  );
}

/**
 * `linked` says the output renders anchors, which is what decides whether the
 * "fix the map" obligation applies: it is a link or it is nothing, and baking
 * its label into an exported image would only add noise. It is FOSSGIS' term,
 * so it rides along with the OSRM credit and nothing else.
 *
 * `fromPaintedTiles` credits a layer by what its tiles report having drawn
 * rather than by the countries in view. Only for the map on screen — an export
 * covers an area the painted tiles say nothing about.
 *
 * `pending` comes back while what to credit isn't known yet: a detail's
 * coverage loading, or the countries in view (`countriesPending`) where a
 * credit depends on them.
 */
function useCategorizedAttribution(
  layers: readonly string[],
  countries?: string[],
  creditRouting = true,
  linked = false,
  fromPaintedTiles = false,
  countriesPending = false,
) {
  const cachedMaps = useAppSelector((state) => state.map.cachedMaps);

  const integratedLayerDefMap = useAppSelector(integratedLayerDefMapSelector);

  const libraryDefs = useAppSelector(integratedLayerDefsSelector);

  const namedDefs = useAppSelector(namedLayerDefsSelector);

  // A named map credits its source's data under its own id.
  const integratedLayerDefs = [...libraryDefs, ...namedDefs];

  const routingAttrs = useRoutingAttributions();

  const viewshedCredits = useAppSelector(
    (state) => state.viewshed.render?.attributions,
  );

  const tileAttribution = useTileAttribution();

  const licenses = useTileLicenses();

  const terrainLicenses = useTerrainLicenses();

  const bounds = useAppSelector((state) => state.map.bounds);

  const tileZoom = useTileZoom();

  const online = useOnline();

  const customLayers = useAppSelector(resolvedCustomLayersSelector);

  const drawnCachedMaps = cachedMaps.filter((cm) => layers.includes(cm.type));

  const coverages = useTileCoverages([
    ...integratedLayerDefs.flatMap((def) =>
      layers.includes(def.type) && 'detail' in def && def.detail
        ? [def.detail.coverageUrl]
        : [],
    ),
    ...drawnCachedMaps.flatMap((cm) =>
      cm.coverageUrl ? [cm.coverageUrl] : [],
    ),
  ]);

  // Layers with a detail whose own tiles are all covered by it on screen.
  const coveredLayers = new Set<string>();

  // A coverage still loading leaves which source drew the view unknown.
  let coveragePending = false;

  // What a coverage says of the tiles on screen, each source judged at the zoom
  // it draws at; nothing for an export or a coverage not known yet.
  const coversAt = (
    coverageUrl: string,
    scaleWithDpi: boolean | undefined,
    maxNativeZoom: number | undefined,
  ) => {
    const coverage = coverages.get(coverageUrl);

    if (
      fromPaintedTiles &&
      bounds &&
      !coverage &&
      !coverageFailing(coverageUrl)
    ) {
      coveragePending = true;
    }

    return fromPaintedTiles && coverage && bounds
      ? coversInBounds(coverage, bounds, tileZoom(scaleWithDpi, maxNativeZoom))
      : undefined;
  };

  // A source with a coverage is credited only where it has data on screen.
  const creditWhereCovered = (
    coverageUrl: string,
    scaleWithDpi: boolean | undefined,
    maxNativeZoom: number | undefined,
    attribution: AttributionDef[],
  ) => {
    const covers = coversAt(coverageUrl, scaleWithDpi, maxNativeZoom);

    if (!covers?.size || covers.has('partial') || covers.has('full')) {
      guessed.push(...attribution);
    }
  };

  // A layer with a detail credits each of its two sources only where its tiles
  // are on screen.
  const creditDetail = (
    def: IsTileLayerDef & { type: string },
    detail: TileDetailDef,
  ) => {
    creditWhereCovered(
      detail.coverageUrl,
      def.scaleWithDpi,
      detail.maxNativeZoom,
      detail.attribution,
    );

    const baseCovers = coversAt(
      detail.coverageUrl,
      def.scaleWithDpi,
      def.maxNativeZoom,
    );

    if (
      baseCovers?.size &&
      !baseCovers.has('partial') &&
      !baseCovers.has('none')
    ) {
      coveredLayers.add(def.type);
    }
  };

  // A layer whose tiles reported their datasets is credited from those and
  // skips the country filter — the codes are the exact answer it approximates.
  const exact: AttributionDef[] = [];

  const guessed: AttributionDef[] = [];

  // A shading layer's tiles name terrain-tiles' datasets, read by its own
  // dictionary. Where they can't be read it credits every source it could have
  // drawn on, narrowed by the countries in view: its floor alone names none.
  const creditShading = (type: string, floor: AttributionDef[]) => {
    const resolved = fromPaintedTiles
      ? resolveTileCodes(tileAttribution[type], terrainLicenses, floor)
      : null;

    if (resolved) {
      exact.push(...resolved);
    } else {
      guessed.push(
        ...floor,
        ...(terrainLicenses ? licenseAttributions(terrainLicenses) : []),
      );
    }
  };

  for (const def of integratedLayerDefs) {
    if (!layers.includes(def.type)) {
      continue;
    }

    if (def.technology === 'parametricShading') {
      creditShading(def.type, def.attribution);

      continue;
    }

    if ('detail' in def && def.detail) {
      creditDetail(def, def.detail);

      if (coveredLayers.has(def.type)) {
        continue;
      }
    }

    const resolved = fromPaintedTiles
      ? resolveTileCodes(tileAttribution[def.type], licenses)
      : null;

    if (resolved) {
      exact.push(...resolved);
    } else {
      guessed.push(...def.attribution);

      // Only an export credits every dataset the renderer could have drawn on,
      // narrowed by the countries in view. On screen a dataset is named by the
      // tiles that drew it or not at all.
      if (!fromPaintedTiles && licenses && reportsTileCodes(def)) {
        guessed.push(...licenseAttributions(licenses));
      }
    }
  }

  // A cached map is credited by its painted tiles where they all carry codes,
  // else by the union of everything it downloaded, with the dictionary it
  // carries for offline; a map from before that wears its source layer's credit.
  for (const cm of drawnCachedMaps) {
    const source =
      cachedMapSource(cm, integratedLayerDefMap[cm.sourceType]) ??
      RETIRED_SOURCE_LAYERS[cm.sourceType];

    // the map's own copy where the source isn't loaded
    const attribution = source?.attribution ?? cm.attribution ?? [];

    // a stand-in for part of its layer credits where its coverage has data
    if (cm.coverageUrl && cm.technology === 'tile') {
      creditWhereCovered(
        cm.coverageUrl,
        cm.scaleWithDpi,
        // the depth it is drawn from
        drawnEnvelope(cm, online, customLayers, integratedLayerDefMap)
          ?.maxNativeZoom ?? cm.maxNativeZoom,
        attribution,
      );

      continue;
    }

    // Only the renderer's own layers report their datasets at all.
    const fromRenderer = reportsTileCodes(cm);

    const painted = fromPaintedTiles ? tileAttribution[cm.type] : null;

    const resolved = fromRenderer
      ? (resolveTileCodes(painted, licenses) ??
        resolveTileCodes(painted, cm.attributionLicenses) ??
        resolveTileCodes(cm.attributionCodes, cm.attributionLicenses))
      : null;

    if (resolved) {
      exact.push(...resolved);
    } else {
      guessed.push(...attribution);

      // As for a layer on screen: a map that couldn't say what it drew credits
      // everything it could have drawn on, rather than the floor alone.
      if (fromRenderer && licenses) {
        guessed.push(...licenseAttributions(licenses));
      }
    }
  }

  const defs = [
    ...exact,
    ...[...guessed, ...(creditRouting ? routingAttrs : [])].filter((def) =>
      coversCountries(def, countries),
    ),
  ];

  // Past the country filter: the service names the models its render was
  // answered from, which the viewport it is looked at from cannot narrow.
  const terrainDefs = layers.includes('v') ? (viewshedCredits ?? []) : [];

  const categorized = categorize([
    ...defs,
    ...terrainDefs,
    ...(linked && defs.includes(OSRM_ROUTING_ATTR) ? [FIXTHEMAP_ATTR] : []),
  ]);

  const allEsriAttribution = useAppSelector(
    (state) => state.map.esriAttribution,
  );

  // Esri's contributors are its `S` tiles', which the detail may cover whole.
  const esriAttribution = coveredLayers.has('S') ? [] : allEsriAttribution;

  return {
    categorized,
    esriAttribution,
    pending:
      coveragePending ||
      (countriesPending && guessed.some((def) => def.country !== undefined)),
  };
}

/**
 * An attribution's display name; only `nameKey` ones are translated, and a
 * label that isn't plain text cannot be burnt into an image or copied.
 */
export function creditName(
  def: AttributionDef,
  m: Messages | undefined,
): string {
  if (def.name) {
    return def.name;
  }

  const label = def.nameKey ? m?.mapLayers.attr[def.nameKey] : undefined;

  return typeof label === 'string' ? label : '';
}

/** One category's credits, linked where they have a URL; a nameless one is left out. */
export function CreditNames({
  attributions,
}: {
  attributions: AttributionDef[];
}): ReactElement {
  const m = useMessages();

  return (
    <>
      {attributions
        .map((a) => ({
          a,
          name: a.name || (a.nameKey && m?.mapLayers.attr[a.nameKey]),
        }))
        .filter(({ name }) => name)
        .map(({ a, name }, j) => (
          <Fragment key={j}>
            {j > 0 && SEPARATOR}
            {a.url ? (
              <a href={a.url} target="_blank" rel="noopener noreferrer">
                {name}
              </a>
            ) : (
              name
            )}
          </Fragment>
        ))}
    </>
  );
}

export function categorize(
  attributions: AttributionDef[],
): { type: AttributionDef['type']; attributions: AttributionDef[] }[] {
  const res: Partial<Record<AttributionDef['type'], AttributionDef[]>> = {};

  // the same source can be listed by several layers under separate defs
  const seen = new Set<string>();

  for (const attribution of attributions) {
    let x = res[attribution.type];

    if (!x) {
      x = [];

      res[attribution.type] = x;
    }

    // whitespace folded: a cached map's stored copy of a name may predate its no-break spaces
    const key = `${attribution.type}\0${(attribution.name ?? attribution.nameKey)?.replaceAll('\xa0', ' ')}\0${attribution.url}`;

    if (!seen.has(key)) {
      seen.add(key);

      x.push(attribution);
    }
  }

  const keys = Object.keys(res) as AttributionDef['type'][];

  return keys.map((type) => ({
    type,
    attributions: res[type] as AttributionDef[],
  }));
}
