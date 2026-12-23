import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { languageItems } from '@features/mainMenu/components/languageItems.js';
import { isPremium } from '@features/premium/premium.js';
import { hasElevation } from '@features/tracking/chartTrack.js';
import { VIEWSHED_LAYER } from '@features/viewshed/api.js';
import { grantedViewshed, viewshedScale } from '@features/viewshed/request.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { usePersistentState } from '@shared/hooks/usePersistentState.js';
import { LanguageSchema } from '@shared/langUtils.js';
import { isInvalidInt } from '@shared/numberValidator.js';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Form,
  InputGroup,
  ToggleButton,
  ToggleButtonGroup,
} from 'react-bootstrap';
import { FaClipboard, FaCode } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { setActiveModal } from '../store/actions.js';
import {
  EMBED_OPTIONS,
  type EmbedOption,
  embedFlag,
  LAYER_TOOLBARS_FLAGS,
  type LayerToolbars,
  shownByDefault,
} from '../store/embedPolicy.js';
import {
  dataColorizedSelector,
  trackGeojsonIsSuitableForElevationChart,
} from '../store/selectors.js';
import { useEmbedMessages } from './embedMapModal/translations/useEmbedMessages.js';

type Props = { show: boolean };

// The URL params carrying each kind of content.
const CONTENT = {
  route: [
    'points',
    'departure',
    'transport',
    'route-mode',
    'milestones',
    'trip-distance',
    'trip-seed',
    'iso-buckets',
    'iso-distance-limit',
    'iso-time-limit',
    'iso-reverse',
    'route-params-hash',
    'route-colorize-by',
    'route-colorize-legend',
  ],
  drawing: [
    'point',
    'info-point',
    'line',
    'polygon',
    'track-colorize-by',
    'track-colorize-prop',
    'track-colorize-legend',
    'toposcope',
  ],
  objects: ['objects'],
  tracking: [
    'track',
    'follow',
    'tracking-colorize-by',
    'tracking-colorize-legend',
  ],
} as const;

type ContentKind = keyof typeof CONTENT;

const CONTENT_KINDS = Object.keys(CONTENT) as ContentKind[];

// An embed opens no modal and no tool; `embed=` and `lang=` are the wizard's.
const ALWAYS_DROPPED = ['show', 'embed', 'lang', 'tool', 'tools'];

const hashParts = (href: string) =>
  new URL(href).hash.slice(1).split('&').filter(Boolean);

const keyOf = (part: string) => part.split('=', 1)[0];

// What `elevation-chart=` charts; the recorder is never in an embed.
function chartContent(value: string): ContentKind | null {
  return value === 'route-planner'
    ? 'route'
    : value === 'track-viewer'
      ? 'drawing'
      : value.startsWith('tracking')
        ? 'tracking'
        : null;
}

// What the preview's visitor may change: the view and the map.
const VIEW_KEYS = new Set(['map', 'layers']);

/** `href` with the view of `from`. */
function withView(href: string, from: string): string {
  const url = new URL(href);

  url.hash = [
    ...hashParts(from).filter((part) => VIEW_KEYS.has(keyOf(part))),
    ...hashParts(href).filter((part) => !VIEW_KEYS.has(keyOf(part))),
  ].join('&');

  return url.toString();
}

type EmbedSettings = {
  flags: string[];
  dropped: ReadonlySet<ContentKind>;
  /** A language code, or `''` for the visitor's browser's. */
  lang: string;
};

function embedUrl(
  href: string,
  { flags, dropped, lang }: EmbedSettings,
): string {
  const droppedKeys = new Set<string>([
    ...ALWAYS_DROPPED,
    ...[...dropped].flatMap((kind) => CONTENT[kind]),
  ]);

  const chart = hashParts(href)
    .find((part) => keyOf(part) === 'elevation-chart')
    ?.slice('elevation-chart='.length);

  const charted = chart && chartContent(decodeURIComponent(chart));

  if (
    chart !== undefined &&
    (!charted ||
      dropped.has(charted) ||
      flags.includes(embedFlag('elevationChart')))
  ) {
    droppedKeys.add('elevation-chart').add('elevation-chart-range');
  }

  const parts = hashParts(href).filter((part) => !droppedKeys.has(keyOf(part)));

  if (flags.length) {
    parts.push(`embed=${flags.join(',')}`);
  }

  if (lang) {
    parts.push(`lang=${lang}`);
  }

  const url = new URL(href);

  url.hash = parts.join('&');

  return url.toString();
}

const HIDDEN_KEY = 'fm.embedMap.hidden';

const serializeHidden = (hidden: ReadonlySet<EmbedOption>) =>
  [...hidden].join(',');

const deserializeHidden = (value: string | null) =>
  new Set(EMBED_OPTIONS.filter((option) => value?.split(',').includes(option)));

// An option not offered keeps its default, so the code carries no flag for it.
const flagsOf = (
  hidden: ReadonlySet<EmbedOption>,
  offered: readonly EmbedOption[],
  toolbars: LayerToolbars | null,
) => [
  ...offered
    .filter((option) => !hidden.has(option) !== shownByDefault(option))
    .map(embedFlag),
  ...(toolbars && toolbars !== 'minimal'
    ? [LAYER_TOOLBARS_FLAGS[toolbars]]
    : []),
];

const LAYER_TOOLBARS: readonly LayerToolbars[] = ['full', 'minimal', 'none'];

const toToolbars = (value: string | null): LayerToolbars =>
  LAYER_TOOLBARS.find((t) => t === value) ?? 'minimal';

// The layers whose toolbar `embed=` governs.
const TOOLBAR_LAYERS = ['v', 'R', 'I', 'A'];

const identity = <T,>(value: T): T => value;

const toWidth = (value: string | null) => value ?? '640';

const toHeight = (value: string | null) => value ?? '480';

const toLang = (value: string | null) =>
  LanguageSchema.safeParse(value).data ?? '';

const SIZE_MIN = 100;

const WIDTH_MAX = 1600;

const HEIGHT_MAX = 1200;

export default function EmbedMapModal({ show }: Props): ReactElement {
  const m = useMessages();

  const lm = useEmbedMessages();

  const dispatch = useDispatch();

  const [width, , setWidth] = usePersistentState<string>(
    'fm.embedMap.width',
    identity,
    toWidth,
  );

  const [height, , setHeight] = usePersistentState<string>(
    'fm.embedMap.height',
    identity,
    toHeight,
  );

  const [hidden, setHidden] = usePersistentState(
    HIDDEN_KEY,
    serializeHidden,
    deserializeHidden,
  );

  const routeFound = useAppSelector(
    (state) => state.routePlanner.alternatives.length > 0,
  );

  const trackFound = useAppSelector(trackGeojsonIsSuitableForElevationChart);

  const routeColorized = useAppSelector((state) =>
    Boolean(state.routePlannerSettings.colorizeBy),
  );

  const dataColorized = useAppSelector(dataColorizedSelector);

  const trackingColorized = useAppSelector(
    (state) =>
      Boolean(state.trackingSettings.colorizeBy) &&
      state.tracking.tracks.length > 0,
  );

  const trackingCharted = useAppSelector((state) =>
    state.tracking.tracks.some((track) => hasElevation(track.trackPoints)),
  );

  const searchResultFound = useAppSelector(
    (state) =>
      state.search.results.length > 0 ||
      state.search.selectedResults.length > 0,
  );

  // The legend, the profile and the lookup only where the embed has something
  // for them.
  const offeredFor = (
    dropped: ReadonlySet<ContentKind>,
    hidden: ReadonlySet<EmbedOption>,
  ) => {
    const route = routeFound && !dropped.has('route');

    const data = !dropped.has('drawing');

    const tracking = !dropped.has('tracking');

    return EMBED_OPTIONS.filter((option) => {
      switch (option) {
        case 'legend':
          return (
            (route && routeColorized) ||
            (data && dataColorized) ||
            (tracking && trackingColorized)
          );

        case 'elevationChart':
          return route || (data && trackFound) || (tracking && trackingCharted);

        case 'lookup':
          return searchResultFound || !hidden.has('search');

        default:
          return true;
      }
    });
  };

  // What the map holds as the wizard opens.
  const [present] = useState(() => {
    const keys = new Set(hashParts(window.location.href).map(keyOf));

    return CONTENT_KINDS.filter((kind) =>
      CONTENT[kind].some((key) => keys.has(key)),
    );
  });

  const [dropped, setDropped] = useState<ReadonlySet<ContentKind>>(
    () => new Set(),
  );

  const offered = offeredFor(dropped, hidden);

  const [lang, setLang] = usePersistentState(
    'fm.embedMap.lang',
    identity<string>,
    toLang,
  );

  const [toolbars, setToolbars] = usePersistentState(
    'fm.embedMap.layerToolbars',
    identity<LayerToolbars>,
    toToolbars,
  );

  const toolbarsOffered = useAppSelector((state) =>
    state.map.layers.some((layer) => TOOLBAR_LAYERS.includes(layer)),
  );

  const flags = flagsOf(hidden, offered, toolbarsOffered ? toolbars : null);

  const viewshedSettings = useAppSelector((state) => state.viewshedSettings);

  const viewshedShown = useAppSelector(
    (state) =>
      state.map.layers.includes(VIEWSHED_LAYER) &&
      state.viewshed.viewpoint !== null,
  );

  const premium = useAppSelector((state) => isPremium(state.auth.user));

  const nfKm = useNumberFormat({
    style: 'unit',
    unit: 'kilometer',
    maximumFractionDigits: 0,
  });

  const nfM = useNumberFormat({
    style: 'unit',
    unit: 'meter',
    maximumFractionDigits: 1,
  });

  // Visitors are never signed in, so a premium author's viewshed renders
  // coarser or shorter for them.
  const visitorGrants = grantedViewshed(viewshedSettings, false);

  const authorGrants = grantedViewshed(viewshedSettings, premium);

  const visitorExtent =
    viewshedShown &&
    (visitorGrants.radiusKm !== authorGrants.radiusKm ||
      visitorGrants.detail !== authorGrants.detail)
      ? `${nfKm.format(visitorGrants.radiusKm)} · ${nfM.format(viewshedScale(visitorGrants.radiusKm, visitorGrants.detail))}/px`
      : null;

  const [iframeSrc, setIframeSrc] = useState(() =>
    embedUrl(window.location.href, { flags, dropped, lang }),
  );

  // The code's URL: the preview's, as its visitor moves the view.
  const [url, setUrl] = useState(iframeSrc);

  const iframe = useRef<HTMLIFrameElement | null>(null);

  const flagsKey = flags.join(',');

  // The preview's own URL carries its view as it changes.
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      const href = iframe.current?.contentWindow?.location.href;

      if (
        href &&
        e.source === iframe.current?.contentWindow &&
        e.data?.freemap?.action === 'urlUpdated'
      ) {
        setUrl(
          embedUrl(href, {
            flags: flagsKey ? flagsKey.split(',') : [],
            dropped: new Set(),
            lang,
          }),
        );
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [flagsKey, lang]);

  // Every change reloads the preview, keeping the view its visitor moved to.
  const reload = (
    changed: Partial<{
      hidden: ReadonlySet<EmbedOption>;
      dropped: ReadonlySet<ContentKind>;
      lang: string;
      toolbars: LayerToolbars;
    }>,
  ) => {
    const next = { hidden, dropped, lang, toolbars, ...changed };

    const src = embedUrl(withView(window.location.href, url), {
      flags: flagsOf(
        next.hidden,
        offeredFor(next.dropped, next.hidden),
        toolbarsOffered ? next.toolbars : null,
      ),
      dropped: next.dropped,
      lang: next.lang,
    });

    setIframeSrc(src);

    setUrl(src);
  };

  const toggleOption = (option: EmbedOption) => {
    const next = new Set(hidden);

    if (!next.delete(option)) {
      next.add(option);
    }

    setHidden(next);

    reload({ hidden: next });
  };

  const toggleContent = (kind: ContentKind) => {
    const next = new Set(dropped);

    if (!next.delete(kind)) {
      next.add(kind);
    }

    setDropped(next);

    reload({ dropped: next });
  };

  const changeLang = (value: string) => {
    const next = toLang(value);

    setLang(next);

    reload({ lang: next });
  };

  const changeToolbars = (next: LayerToolbars) => {
    setToolbars(next);

    reload({ toolbars: next });
  };

  const close = () => {
    dispatch(setActiveModal(null));
  };

  const allow = ['fullscreen'];

  if (!hidden.has('locateMe')) {
    allow.push('geolocation');
  }

  const invalidWidth = isInvalidInt(width, true, SIZE_MIN, WIDTH_MAX);

  const invalidHeight = isInvalidInt(height, true, SIZE_MIN, HEIGHT_MAX);

  const invalid = invalidWidth || invalidHeight;

  const code = invalid
    ? ''
    : `<iframe src="${url}" style="width: ${width}px; height: ${height}px; border: 0" allowfullscreen allow="${allow.join(
        ';',
      )}"></iframe>`;

  const handleCopyClick = () => {
    // Missing in an insecure context; nothing to report then.
    navigator.clipboard?.writeText(code).catch(() => undefined);
  };

  const optionLabels: Record<EmbedOption, ReactNode> = {
    search: lm?.enableSearch,
    mapSwitch: lm?.enableMapSwitch,
    locateMe: lm?.enableLocateMe,
    legend: lm?.enableLegend,
    elevationChart: m?.general.elevationProfile,
    fullscreen: m?.general.fullscreen,
    lookup: lm?.enableLookup,
    mapViewMenu: lm?.enableMapViewMenu,
  };

  const contentLabels: Record<ContentKind, ReactNode> = {
    route: m?.tools.routePlanner,
    drawing: m?.tools.dataViewer,
    objects: m?.tools.objects,
    tracking: m?.tools.tracking,
  };

  const toolbarsLabels: Record<LayerToolbars, ReactNode> = {
    full: lm?.toolbarsFull,
    minimal: lm?.toolbarsMinimal,
    none: lm?.toolbarsNone,
  };

  useDocumentTitle(show ? m?.mainMenu.embedMap : undefined);

  return (
    <Modal
      show={show}
      onHide={close}
      className="dynamic"
      contentClassName="bg-body-tertiary"
      scrollable
    >
      <Modal.Header closeButton>
        <Modal.Title>
          <FaCode /> <Text k="mainMenu.embedMap" />
        </Modal.Title>
        <ManualHeaderButton chapter="devices" />
      </Modal.Header>

      <Modal.Body>
        <Form.Group controlId="dimensions" className="mb-3">
          <Form.Label className="required">
            <Text m={lm} k="dimensions" />
          </Form.Label>

          <div className="d-flex flex-wrap gap-2">
            <InputGroup hasValidation className="w-auto">
              <InputGroup.Text>
                <Text m={lm} k="width" />
              </InputGroup.Text>

              <Form.Control
                type="number"
                value={width}
                min={SIZE_MIN}
                max={WIDTH_MAX}
                step={10}
                style={{ width: '6em' }}
                isInvalid={invalidWidth}
                required
                onChange={setWidth}
              />

              <Form.Control.Feedback type="invalid">
                <Text>
                  {(m) =>
                    m.general.valueRange({
                      min: `${SIZE_MIN}\u00a0px`,
                      max: `${WIDTH_MAX}\u00a0px`,
                    })
                  }
                </Text>
              </Form.Control.Feedback>
            </InputGroup>

            <InputGroup hasValidation className="w-auto">
              <InputGroup.Text>
                <Text m={lm} k="height" />
              </InputGroup.Text>

              <Form.Control
                type="number"
                value={height}
                min={SIZE_MIN}
                max={HEIGHT_MAX}
                step={10}
                style={{ width: '6em' }}
                isInvalid={invalidHeight}
                required
                onChange={setHeight}
              />

              <Form.Control.Feedback type="invalid">
                <Text>
                  {(m) =>
                    m.general.valueRange({
                      min: `${SIZE_MIN}\u00a0px`,
                      max: `${HEIGHT_MAX}\u00a0px`,
                    })
                  }
                </Text>
              </Form.Control.Feedback>
            </InputGroup>
          </div>
        </Form.Group>

        <Form.Group controlId="embed-lang" className="mb-3">
          <Form.Label>
            <Text k="mainMenu.language" />
          </Form.Label>

          <Form.Select
            className="w-auto"
            value={lang}
            onChange={(e) => changeLang(e.currentTarget.value)}
          >
            <option value="">{m?.mainMenu.automaticLanguage}</option>

            {languageItems.map(({ code, name, flag }) => (
              <option key={code} value={code}>
                {flag} {name}
              </option>
            ))}
          </Form.Select>
        </Form.Group>

        <Form.Label className="d-block">
          <Text m={lm} k="enableFeatures" />
        </Form.Label>

        <div className="d-flex flex-wrap gap-2">
          {offered.map((option) => (
            <ToggleButton
              key={option}
              id={`embed-option-${option}`}
              type="checkbox"
              variant="outline-primary"
              value={option}
              checked={!hidden.has(option)}
              onChange={() => toggleOption(option)}
            >
              {optionLabels[option]}
            </ToggleButton>
          ))}
        </div>

        {toolbarsOffered && (
          <>
            <Form.Label className="d-block mt-3">
              <Text m={lm} k="layerToolbars" />
            </Form.Label>

            <ToggleButtonGroup
              type="radio"
              name="embed-layer-toolbars"
              value={toolbars}
              onChange={changeToolbars}
            >
              {LAYER_TOOLBARS.map((value) => (
                <ToggleButton
                  key={value}
                  id={`embed-layer-toolbars-${value}`}
                  variant="outline-primary"
                  value={value}
                >
                  {toolbarsLabels[value]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            {visitorExtent !== null && (
              <Alert variant="warning" className="mt-2 mb-0 py-2">
                {lm?.viewshedFreeTier({ extent: visitorExtent })}
              </Alert>
            )}
          </>
        )}

        {present.length > 0 && (
          <>
            <Form.Label className="d-block mt-3">
              <Text m={lm} k="content" />
            </Form.Label>

            <div className="d-flex flex-wrap gap-2">
              {present.map((kind) => (
                <ToggleButton
                  key={kind}
                  id={`embed-content-${kind}`}
                  type="checkbox"
                  variant="outline-primary"
                  value={kind}
                  checked={!dropped.has(kind)}
                  onChange={() => toggleContent(kind)}
                >
                  {contentLabels[kind]}
                </ToggleButton>
              ))}
            </div>
          </>
        )}

        <hr />

        <Form.Label>
          <Text m={lm} k="code" />
        </Form.Label>

        <Form.Control
          as="textarea"
          value={code}
          readOnly
          rows={3}
          disabled={invalid}
        />

        <Form.Text>
          <a href="/embed-examples/" target="_blank" rel="noopener">
            <Text m={lm} k="examples" />
          </a>
        </Form.Text>

        {!invalid && (
          <div className="mt-3">
            <Form.Label>
              <Text m={lm} k="example" />
            </Form.Label>

            <div style={{ overflowX: 'auto' }}>
              <iframe
                // A changed hash alone would not reload it.
                key={iframeSrc}
                title="Freemap.sk"
                style={{
                  width: `${width}px`,
                  height: `${height}px`,
                  border: '0',
                  display: 'block',
                  margin: '0 auto',
                }}
                src={iframeSrc}
                allowFullScreen
                allow={allow.join(';')}
                ref={iframe}
              />
            </div>
          </div>
        )}
      </Modal.Body>

      <FmModalFooter>
        <FmFooterButton
          onClick={handleCopyClick}
          disabled={invalid}
          icon={<FaClipboard />}
          label={m?.general.copyCode}
        />

        <FmDismissButton label={m?.general.close} onClick={close} />
      </FmModalFooter>
    </Modal>
  );
}
