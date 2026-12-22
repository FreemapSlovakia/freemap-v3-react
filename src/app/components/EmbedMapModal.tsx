import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { hasElevation } from '@features/tracking/chartTrack.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { usePersistentState } from '@shared/hooks/usePersistentState.js';
import { isInvalidInt } from '@shared/numberValidator.js';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Form, InputGroup, ToggleButton } from 'react-bootstrap';
import { FaClipboard, FaCode } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { setActiveModal } from '../store/actions.js';
import {
  EMBED_OPTIONS,
  type EmbedOption,
  embedFlag,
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

// An embed opens no modal and no tool.
const ALWAYS_DROPPED = ['show', 'embed', 'tool', 'tools'];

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

function embedUrl(
  href: string,
  flags: string[],
  dropped: ReadonlySet<ContentKind>,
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
) =>
  offered
    .filter((option) => !hidden.has(option) !== shownByDefault(option))
    .map(embedFlag);

const identity = <T,>(value: T): T => value;

const toWidth = (value: string | null) => value ?? '640';

const toHeight = (value: string | null) => value ?? '480';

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

  // The legend and the profile only where the embed has something for them.
  const offeredFor = (dropped: ReadonlySet<ContentKind>) => {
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

  const offered = offeredFor(dropped);

  const flags = flagsOf(hidden, offered);

  const [iframeSrc, setIframeSrc] = useState(() =>
    embedUrl(window.location.href, flags, dropped),
  );

  // The preview's own view, once its visitor moves it.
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
        setUrl(embedUrl(href, flagsKey ? flagsKey.split(',') : [], new Set()));
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [flagsKey]);

  const toggleOption = (option: EmbedOption) => {
    const next = new Set(hidden);

    if (!next.delete(option)) {
      next.add(option);
    }

    setHidden(next);

    const nextFlags = flagsOf(next, offered);

    iframe.current?.contentWindow?.postMessage(
      { freemap: { action: 'setEmbedFeatures', payload: nextFlags } },
      '*',
    );

    setUrl((url) => embedUrl(url, nextFlags, new Set()));
  };

  // Content can't be taken from a running map, so the preview reloads.
  const toggleContent = (kind: ContentKind) => {
    const next = new Set(dropped);

    if (!next.delete(kind)) {
      next.add(kind);
    }

    setDropped(next);

    const src = embedUrl(
      window.location.href,
      flagsOf(hidden, offeredFor(next)),
      next,
    );

    setIframeSrc(src);

    setUrl(src);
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
  };

  const contentLabels: Record<ContentKind, ReactNode> = {
    route: m?.tools.routePlanner,
    drawing: m?.tools.dataViewer,
    objects: m?.tools.objects,
    tracking: m?.tools.tracking,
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
        <Form.Group
          controlId="dimensions"
          className="mb-3"
          style={{ maxWidth: '542px' }}
        >
          <Form.Label className="required">
            <Text m={lm} k="dimensions" />
          </Form.Label>

          <div className="d-flex gap-2">
            <InputGroup hasValidation>
              <InputGroup.Text>
                <Text m={lm} k="width" />
              </InputGroup.Text>

              <Form.Control
                type="number"
                value={width}
                min={SIZE_MIN}
                max={WIDTH_MAX}
                step={10}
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

            <InputGroup hasValidation>
              <InputGroup.Text>
                <Text m={lm} k="height" />
              </InputGroup.Text>

              <Form.Control
                type="number"
                value={height}
                min={SIZE_MIN}
                max={HEIGHT_MAX}
                step={10}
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
                // Its src is older than the options toggled since.
                onLoad={(e) =>
                  e.currentTarget.contentWindow?.postMessage(
                    {
                      freemap: { action: 'setEmbedFeatures', payload: flags },
                    },
                    '*',
                  )
                }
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
