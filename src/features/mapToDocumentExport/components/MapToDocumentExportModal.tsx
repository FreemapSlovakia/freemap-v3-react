import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { setActiveModal } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  layerInstancesSelector,
  layerKindsSelector,
} from '@features/map/model/selectors.js';
import { MapAreaToggle } from '@features/mapArea/components/MapAreaToggle.js';
import { useMapAreaSelection } from '@features/mapArea/useMapAreaSelection.js';
import {
  ExportablesSelector,
  useAvailableExportables,
} from '@features/mapFeaturesExport/components/ExportablesSelector.js';
import type { Exportable } from '@features/mapFeaturesExport/model/actions.js';
import { OutsideCoverageAlert } from '@features/offlineMapExport/components/OutsideCoverageAlert.js';
import {
  type ExportableMap,
  useExportableMaps,
} from '@features/offlineMapExport/model/useExportableMaps.js';
import { isPremium } from '@features/premium/premium.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { copyToClipboard } from '@shared/clipboardUtils.js';
import {
  creditName,
  useRoutingAttributions,
} from '@shared/components/Attribution.js';
import { FitToggleButtonGroup } from '@shared/components/FitButtonGroup.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import {
  useConfirm,
  useConfirmCancel,
} from '@shared/components/ModalProvider.js';
import { OfflineAlert } from '@shared/components/OfflineAlert.js';
import { ShareCreditsAlert } from '@shared/components/ShareCreditsAlert.js';
import { SplitButton } from '@shared/components/SplitButton.js';
import { useExportPrices } from '@shared/exportPrices.js';
import { formatSize } from '@shared/formatSize.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import {
  type AttributionDef,
  FIXTHEMAP_ATTR,
  FM_ATTR,
  OSM_DATA_ATTR,
  OSRM_ROUTING_ATTR,
  RENDERER_ROUTES,
  SHADING_SOURCE,
  TERRAIN_TILES_URL,
} from '@shared/mapDefinitions.js';
import outdoorBody from '@shared/mapLibrary/defs/outdoor.js';
import { isInvalidInt } from '@shared/numberValidator.js';
import { saveBlob } from '@shared/saveBlob.js';
import { currentSite } from '@shared/sites.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import {
  type ChangeEvent,
  type ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Button,
  Form,
  InputGroup,
  Spinner,
  ToggleButton,
} from 'react-bootstrap';
import {
  FaChevronLeft,
  FaCopy,
  FaDownload,
  FaExternalLinkAlt,
  FaPrint,
  FaTimes,
} from 'react-icons/fa';
import { useDispatch, useStore } from 'react-redux';
import {
  ExportTooLargeError,
  exportMapToDocument,
  type MapToDocumentExportResult,
} from '../model/exportMapToDocument.js';
import {
  backgroundZoomCap,
  backgroundZoomsOf,
  needsPremiumTiles,
  resolvePrint,
} from '../model/printScale.js';
import {
  BASE_LAYERS,
  type CustomLayerOrder,
  type ExtraLayer,
  type Format,
  FormatSchema,
  GROUND_COVER_BACKGROUND,
  OPAQUE_FORMATS,
} from '../model/types.js';
import { useExportSettings } from '../model/useExportSettings.js';
import { loadMapToDocumentExportMessages } from '../translations/loadMapToDocumentExportMessages.js';
import { useMapToDocumentExportMessages } from '../translations/useMapToDocumentExportMessages.js';
import { DataLayerStyleFields } from './DataLayerStyleFields.js';
import { ExportLayersField } from './ExportLayersField.js';
import { type Decoration, MapDecorationsField } from './MapDecorationsField.js';
import {
  type PrintDraft,
  PrintSizeFields,
  toNumber,
} from './PrintSizeFields.js';

type Props = { show: boolean };

const MIN_ZOOM = outdoorBody.minZoom ?? 0;

const MAX_ZOOM = outdoorBody.maxNativeZoom ?? 20;

const MAP_PREMIUM_FROM_ZOOM = outdoorBody.premiumFromZoom ?? MAX_ZOOM + 1;

/** libwebp's limit; the renderer fails a larger WebP. */
const WEBP_MAX_SIDE = 16383;

const PRINT_LIMITS = {
  minZoom: MIN_ZOOM,
  maxZoom: MAX_ZOOM,
  minDpi: 60,
  maxDpi: 960,
  // What 960 DPI gives at the zoom's own scale.
  maxPxPerMapPx: 10,
};

/**
 * Whether the export paints every pixel: the whole outdoor map, or a raster
 * background beneath it. Anything else is partly transparent.
 */
function isOpaque(
  selection: {
    baseMap: boolean;
    buildings: boolean;
    background: string | null;
  },
  backgrounds: ExportableMap[],
) {
  return (
    (selection.baseMap &&
      selection.buildings &&
      selection.background === GROUND_COVER_BACKGROUND) ||
    backgrounds.some((def) => def.type === selection.background)
  );
}

function mapZoom(state: RootState) {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(state.map.zoom)));
}

function initialPrintDraft(state: RootState): PrintDraft {
  return { zoom: mapZoom(state), paper: null, px: null, locked: [] };
}

export default function MapToDocumentExportModal({
  show,
}: Props): ReactElement {
  const m = useMessages();

  const online = useOnline();

  const mtde = useMapToDocumentExportMessages();

  useDocumentTitle(show ? m?.mainMenu.mapToDocumentExport : undefined);

  const {
    area,
    setArea,
    areaBbox,
    bbox,
    selecting: selectingArea,
    startSelecting,
  } = useMapAreaSelection();

  const [settings, updateSettings] = useExportSettings();

  // The finished file and the credits the render reported for it. Non-null puts
  // the modal in its result state, which replaces the options form — so nothing
  // that would change the next render is reachable until it is cleared.
  const [result, setResult] = useState<{
    file: MapToDocumentExportResult;
    /**
     * The credits only the app knows, as they stood when this render was made.
     * Snapshotted rather than re-derived: the store can gain or lose a route
     * behind the modal, and what is listed has to stay what was drawn.
     */
    extras: AttributionDef[];
  } | null>(null);

  // Whether this result was opened in a tab of its own, which is a copy of the
  // file the modal no longer owns — and so nothing left to lose by closing.
  const [opened, setOpened] = useState(false);

  const store = useStore<RootState>();

  // Not persisted: each export starts from the zoom the map is at.
  const [printDraft, setPrintDraft] = useState(() =>
    initialPrintDraft(store.getState()),
  );

  // The modal outlives its own hiding by a second, so a reopen inside that
  // window would otherwise land on the last export's result.
  useEffect(() => {
    if (show) {
      setResult(null);

      setOpened(false);

      setPrintDraft(initialPrintDraft(store.getState()));
    }
  }, [show, store]);

  // Drawing an area usually means moving the map first, so a newly drawn one
  // takes the map's zoom again; the locks stay. A cancelled drawing changes
  // nothing.
  const lastAreaBbox = useRef(areaBbox);

  useEffect(() => {
    if (areaBbox === lastAreaBbox.current) {
      return;
    }

    lastAreaBbox.current = areaBbox;

    setPrintDraft((draft) => ({
      ...draft,
      zoom: mapZoom(store.getState()),
      paper: draft.locked.includes('paper') ? draft.paper : null,
    }));
  }, [areaBbox, store]);

  const {
    scale,
    customLayerOrder,
    format,
    scaleBar,
    northArrow,
    attribution: attributionEnabled,
    logo: logoEnabled,
    legend: legendEnabled,
    glow,
    glowColor,
    glowWidth,
    labelColor,
    labelWeight,
    labelSize,
    webpLossy,
    baseMap,
    buildings,
    background,
    layers,
  } = settings;

  const exportableMaps = useExportableMaps();

  // The renderer's own maps would only repeat what it draws itself, and an
  // overlay is no ground.
  const backgrounds = useMemo(
    () =>
      exportableMaps.filter(
        (def) =>
          def.layer !== 'overlay' &&
          !Object.hasOwn(RENDERER_ROUTES, def.exportType),
      ),
    [exportableMaps],
  );

  const backgroundDef = backgrounds.find((def) => def.type === background);

  const pricesLoaded = useExportPrices() !== null;

  const groundCover = background === GROUND_COVER_BACKGROUND;

  // A remembered raster waits for the maps to load; one gone since is none.
  const backgroundPending =
    !pricesLoaded && background !== null && !groundCover;

  const shownBackground =
    pricesLoaded && !backgroundDef && !groundCover ? null : background;

  const premium = isPremium(useAppSelector((state) => state.auth.user));

  const backgroundZooms = useMemo(
    () => (backgroundDef ? backgroundZoomsOf(backgroundDef) : null),
    [backgroundDef],
  );

  const opaqueAllowed = isOpaque(
    { baseMap, buildings, background },
    backgrounds,
  );

  const webp = format === 'webp';

  const lossless = webp && !webpLossy;

  // Each lossy format keeps its own quality, as their defaults differ.
  const qualityKey =
    format === 'jpeg'
      ? 'jpegQuality'
      : webp && webpLossy
        ? 'webpQuality'
        : null;

  const quality = qualityKey ? settings[qualityKey] : '';

  // Vector feature sources (drawing, route, objects, …) selected via the shared
  // exportables vocabulary; default to whatever currently has data, like the
  // data-export modal.
  const availableExportables = useAvailableExportables();

  const [exportables, setExportables] = useState(availableExportables);

  useEffect(() => {
    setExportables(availableExportables);
  }, [availableExportables]);

  const dispatch = useDispatch();

  const confirm = useConfirm();

  const [exporting, setExporting] = useState(false);

  // Aborts the in-flight export requests when the user confirms cancellation.
  const abortRef = useRef<AbortController | null>(null);

  const close = useCallback(() => {
    dispatch(setActiveModal(null));
  }, [dispatch]);

  const printResult = useMemo(
    () =>
      bbox
        ? resolvePrint(
            bbox,
            { ...printDraft, dpi: toNumber(scale) },
            PRINT_LIMITS,
          )
        : null,
    [bbox, printDraft, scale],
  );

  const print = printResult?.ok ? printResult.print : null;

  // Whether a background's tiles for this print are premium ones.
  const backgroundPremiumAt = useCallback(
    (def: ExportableMap) =>
      print !== null &&
      bbox != null &&
      needsPremiumTiles(bbox, print, backgroundZoomsOf(def)),
    [bbox, print],
  );

  const invalidGlowWidth = glow && isInvalidInt(glowWidth, true, 1, 50);

  const invalidLabelWeight = isInvalidInt(labelWeight, true, 100, 900);

  const invalidLabelSize = isInvalidInt(labelSize, true, 1, 100);

  const invalidQuality =
    qualityKey !== null && isInvalidInt(quality, true, 0, 100);

  const toggleLayer = useCallback(
    (layer: ExtraLayer) => {
      updateSettings({
        layers: layers.includes(layer)
          ? layers.filter((l) => l !== layer)
          : [...layers, layer],
      });
    },
    [updateSettings, layers],
  );

  // A partly transparent export the renderer refuses to encode as JPEG, so an
  // opaque format gives way to WebP — lossy when it replaces JPEG, to keep the
  // compression the user chose.
  const updateSelection = useCallback(
    (patch: {
      baseMap?: boolean;
      buildings?: boolean;
      background?: string | null;
    }) => {
      const partial = !isOpaque(
        { baseMap, buildings, background, ...patch },
        backgrounds,
      );

      updateSettings({
        ...patch,
        ...(partial && OPAQUE_FORMATS.includes(format)
          ? {
              format: 'webp',
              ...(format === 'jpeg' ? { webpLossy: true } : {}),
            }
          : {}),
      });
    },
    [updateSettings, baseMap, buildings, background, backgrounds, format],
  );

  // Starts from the map on screen where the export can draw it.
  const preselected = useRef(false);

  useEffect(() => {
    if (!show) {
      preselected.current = false;

      return;
    }

    if (preselected.current) {
      return;
    }

    const state = store.getState();

    const kinds = layerKindsSelector(state);

    const baseType = layerInstancesSelector(state).find(
      (instance) => (instance.kind ?? kinds.get(instance.type)) === 'base',
    )?.type;

    if (baseType && Object.hasOwn(RENDERER_ROUTES, baseType)) {
      updateSelection({ background: GROUND_COVER_BACKGROUND });
    } else if (backgrounds.some((def) => def.type === baseType)) {
      updateSelection({ background: baseType });
    } else if (!pricesLoaded) {
      return;
    }

    preselected.current = true;
  }, [show, store, backgrounds, pricesLoaded, updateSelection]);

  const handleBackgroundChange = useCallback(
    (type: string | null) => {
      // A choice of one's own is not preselected over.
      preselected.current = true;

      updateSelection({ background: type });
    },
    [updateSelection],
  );

  const handleBuildingsChange = useCallback(
    (value: boolean) => {
      updateSelection({ buildings: value });
    },
    [updateSelection],
  );

  const handleBaseMapChange = useCallback(
    (value: boolean) => {
      updateSelection({ baseMap: value });
    },
    [updateSelection],
  );

  const handleLosslessClick = useCallback(() => {
    updateSettings({ webpLossy: false });
  }, [updateSettings]);

  const handleLossyClick = useCallback(() => {
    updateSettings({ webpLossy: true });
  }, [updateSettings]);

  const handleQualityChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (qualityKey) {
        updateSettings({ [qualityKey]: e.currentTarget.value });
      }
    },
    [updateSettings, qualityKey],
  );

  const handleDpiChange = useCallback(
    (value: string) => {
      updateSettings({ scale: value });
    },
    [updateSettings],
  );

  const handleGlowWidthChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      updateSettings({ glowWidth: e.currentTarget.value });
    },
    [updateSettings],
  );

  const handleLabelWeightChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      updateSettings({ labelWeight: e.currentTarget.value });
    },
    [updateSettings],
  );

  const handleLabelSizeChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      updateSettings({ labelSize: e.currentTarget.value });
    },
    [updateSettings],
  );

  const handleCustomLayerOrderChange = useCallback(
    (value: CustomLayerOrder) => {
      updateSettings({ customLayerOrder: value });
    },
    [updateSettings],
  );

  const handleDecorationsChange = useCallback(
    (values: Decoration[]) => {
      const legend = values.includes('legend');

      if (legend && !legendEnabled) {
        trackMatomo(['trackEvent', 'DocumentExport', 'legend']);
      }

      const logo = values.includes('logo');

      if (logo && !logoEnabled) {
        trackMatomo(['trackEvent', 'DocumentExport', 'logo']);
      }

      updateSettings({
        scaleBar: values.includes('scaleBar'),
        northArrow: values.includes('northArrow'),
        attribution: values.includes('attribution'),
        logo,
        legend,
      });
    },
    [updateSettings, legendEnabled, logoEnabled],
  );

  // The routers' credit belongs to the drawn route, so it rides on that
  // exportable rather than on the document merely being made from this map.
  const exportsRoute = exportables.split('|').includes('plannedRoute');

  const routingAttributions = useRoutingAttributions();

  // What the renderer cannot arrive at itself: it is handed the route as plain
  // geometry, so nothing tells it which router drew one.
  // Nor the credit of a background whose tiles don't report their datasets.
  const extraDefs = useMemo(
    () => [
      ...(exportsRoute
        ? routingAttributions.filter((def) => def !== OSM_DATA_ATTR)
        : []),
      ...(backgroundDef && !backgroundDef.shading
        ? (backgroundDef.attribution ?? []).filter((def) => def !== FM_ATTR)
        : []),
    ],
    [exportsRoute, routingAttributions, backgroundDef],
  );

  // The renderer holds this map's and OpenStreetMap's credits only in its own
  // words; the app has them in the reader's, and as links. An empty one — the
  // message bundle not in yet — is left out rather than sent, so the renderer
  // falls back to its own wording instead of being told to draw nothing.
  const attributionParts = useMemo(
    () => ({
      extra: extraDefs.map((def) => creditName(def, m)).filter(Boolean),
      titles: Object.fromEntries(
        [
          ['map', creditName(FM_ATTR, m)],
          ['osm', creditName(OSM_DATA_ATTR, m)],
        ].filter(([, title]) => title),
      ),
    }),
    [extraDefs, m],
  );

  const handleExport = useCallback(async () => {
    if (!print || !bbox) {
      return;
    }

    const ac = new AbortController();

    abortRef.current = ac;

    setExporting(true);

    // How the size was set: the zoom against the map's, and what was locked.
    trackMatomo([
      'trackEvent',
      'DocumentExport',
      'print',
      [
        `zoom${print.zoom - mapZoom(store.getState())}`,
        ...printDraft.locked.map((field) =>
          field === 'paper' ? `paper-${printDraft.paper?.by}` : field,
        ),
      ].join(' '),
    ]);

    if (backgroundDef) {
      trackMatomo([
        'trackEvent',
        'DocumentExport',
        'background',
        backgroundDef.shading ? SHADING_SOURCE : backgroundDef.exportType,
      ]);
    }

    try {
      const file = await exportMapToDocument({
        getState: store.getState,
        signal: ac.signal,
        bbox,
        zoom: print.zoom,
        format,
        quality: qualityKey ? parseInt(quality, 10) : null,
        scale: print.px.width / print.mapPx.width,
        dpi: print.dpi,
        baseMap,
        base: BASE_LAYERS.filter((layer) =>
          layer === 'groundCover' ? groundCover : buildings,
        ),
        background:
          backgroundDef && backgroundZooms
            ? {
                url: backgroundDef.url.replace(/^(?:https?:)?\/\//, 'https://'),
                maxZoom: backgroundZoomCap(backgroundZooms, premium),
                // Only the terrain service's tiles name their datasets.
                licensesUrl: backgroundDef.shading
                  ? `${TERRAIN_TILES_URL}/licenses`
                  : undefined,
              }
            : null,
        layers: [...layers],
        exportables: exportables.split('|').filter(Boolean) as Exportable[],
        customLayerOrder,
        decorations: {
          scaleBar,
          northArrow: northArrow ? (mtde?.northArrowLetter ?? 'N') : false,
          attribution: attributionEnabled && attributionParts,
          logo: logoEnabled && currentSite,
          legend: legendEnabled && { title: mtde?.legend ?? 'Legend' },
        },
        glow: glow
          ? { color: glowColor, width: parseInt(glowWidth, 10) }
          : null,
        label: {
          color: labelColor,
          weight: parseInt(labelWeight, 10),
          size: parseInt(labelSize, 10),
        },
      });

      // The modal stays open on the result: the credits the render reported are
      // an obligation the user has to be able to read and copy.
      setResult({ file, extras: extraDefs });

      setOpened(false);
    } catch (err) {
      if (!ac.signal.aborted) {
        const tooLarge = err instanceof ExportTooLargeError;

        dispatch(
          toastsAdd({
            style: tooLarge ? 'warning' : 'danger',
            messageKey: tooLarge ? 'tooLarge' : 'exportError',
            messageParams: tooLarge
              ? { zoom: err.fittingZoom >= MIN_ZOOM ? err.fittingZoom : null }
              : { err },
            messageLoader: loadMapToDocumentExportMessages,
          }),
        );
      }
    } finally {
      abortRef.current = null;

      setExporting(false);
    }
  }, [
    store,
    dispatch,
    mtde,
    bbox,
    print,
    printDraft,
    exportables,
    format,
    qualityKey,
    quality,
    baseMap,
    buildings,
    groundCover,
    backgroundDef,
    backgroundZooms,
    premium,
    layers,
    customLayerOrder,
    scaleBar,
    northArrow,
    attributionEnabled,
    attributionParts,
    logoEnabled,
    legendEnabled,
    extraDefs,
    glow,
    glowColor,
    glowWidth,
    labelColor,
    labelWeight,
    labelSize,
  ]);

  const askingToCancel = useRef(false);

  const handleCancel = useCallback(async () => {
    // The click can be queued behind the render finishing, and then there is
    // nothing to cancel — and no `exporting` transition left to take the
    // question back down.
    if (!abortRef.current) {
      return;
    }

    askingToCancel.current = true;

    try {
      if (
        await confirm({
          title: mtde?.cancelExportTitle,
          message: mtde?.cancelExportQuestion,
          confirmLabel: m?.general.yes,
          cancelLabel: m?.general.no,
          confirmStyle: 'danger',
        })
      ) {
        // Abort the in-flight export but keep this modal open so the user can
        // tweak the options and try again.
        abortRef.current?.abort();
      }
    } finally {
      askingToCancel.current = false;
    }
  }, [confirm, m, mtde]);

  const confirmCancel = useConfirmCancel();

  // The render can finish while the question is still up, leaving nothing to
  // cancel and a dialog sitting over the result.
  useEffect(() => {
    if (!exporting && askingToCancel.current) {
      confirmCancel();
    }
  }, [exporting, confirmCancel]);

  /**
   * The whole obligation, in the order the renderer draws it: this map, then
   * what the exported features earn, then OpenStreetMap and the datasets the
   * render named. Paired with their names so a def whose label has not loaded
   * yet drops out with it, rather than shifting the rest out of line, and named
   * once however many sources carry the same title.
   */
  const credits = useMemo(() => {
    if (!result) {
      return [];
    }

    const defs = [
      FM_ATTR,
      ...result.extras,
      OSM_DATA_ATTR,
      ...result.file.datasets,
      // FOSSGIS asks for this wherever an OSRM result is shown as a link, which
      // the panel does and the copied text cannot.
      ...(result.extras.includes(OSRM_ROUTING_ATTR) ? [FIXTHEMAP_ATTR] : []),
    ];

    const seen = new Set<string>();

    return defs
      .map((def) => ({ def, name: creditName(def, m) }))
      .filter(({ name }) => {
        if (!name || seen.has(name)) {
          return false;
        }

        seen.add(name);

        return true;
      });
  }, [result, m]);

  const creditsText = credits
    .filter(({ def }) => def !== FIXTHEMAP_ATTR)
    .map(({ name }) => name)
    .join(', ');

  const handleSave = useCallback(async () => {
    if (!result) {
      return;
    }

    try {
      await saveBlob(result.file.blob, result.file.suggestedName);
    } catch (err) {
      // The save picker rejects with `AbortError` when the user backs out of it.
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        dispatch(
          toastsAdd({
            style: 'danger',
            messageKey: 'general.operationError',
            messageParams: { err },
          }),
        );
      }

      return;
    }

    // The file is the point of the modal, so saving it ends the task. The
    // credits go with the user instead: the panel they were read on is gone.
    if (creditsText) {
      dispatch(
        toastsAdd({
          style: 'success',
          messageKey: 'savedCredits',
          messageParams: { credits: creditsText },
          messageLoader: loadMapToDocumentExportMessages,
        }),
      );
    }

    close();
  }, [result, creditsText, dispatch, close]);

  const handleOpen = useCallback(() => {
    if (!result) {
      return;
    }

    // Made only once a preview is asked for, and then never revoked: the tab
    // owns it, and a viewer reading a large PDF in ranges is still fetching long
    // after the click. An export nobody previews holds no URL to begin with, so
    // its blob goes when the modal does.
    const url = URL.createObjectURL(result.file.blob);

    // Not `noopener`: it would make the handle `null` whatever happened, and a
    // refused popup must not count as the user having the file. It buys no
    // isolation here anyway — a `blob:` URL inherits this page's origin.
    const preview = window.open(url, '_blank');

    if (!preview) {
      URL.revokeObjectURL(url);

      return;
    }

    preview.opener = null;

    setOpened(true);
  }, [result]);

  // Close and Back ask before losing a render nothing else reaches. Saving
  // closes the modal itself, so only the preview tab clears this.
  const mayDiscard = useCallback(
    async () =>
      !result ||
      opened ||
      (await confirm({
        title: mtde?.discardExportTitle,
        message: mtde?.discardExportQuestion,
        confirmLabel: m?.general.yes,
        cancelLabel: m?.general.no,
        confirmStyle: 'danger',
      })),
    [confirm, result, opened, m, mtde],
  );

  const handleClose = useCallback(async () => {
    if (await mayDiscard()) {
      close();
    }
  }, [mayDiscard, close]);

  // To the form, its settings kept, for another export.
  const handleBack = useCallback(async () => {
    if (await mayDiscard()) {
      trackMatomo(['trackEvent', 'DocumentExport', 'back']);

      setResult(null);

      setOpened(false);
    }
  }, [mayDiscard]);

  const handleCopyCredits = useCallback(() => {
    void copyToClipboard(dispatch, creditsText);
  }, [dispatch, creditsText]);

  return (
    <Modal
      size="lg"
      show={show}
      onHide={exporting ? handleCancel : handleClose}
      backdrop={exporting ? 'static' : undefined}
      keyboard={!exporting}
      className={selectingArea ? 'd-none' : undefined}
      backdropClassName={selectingArea ? 'd-none' : undefined}
      scrollable
      // The color picker's popover is portalled to <body> (outside this
      // modal's DOM), so the modal's focus trap would steal focus from its
      // inputs the moment they're focused. Disable enforceFocus so R/G/B/A/HEX
      // (and the sliders) stay editable.
      enforceFocus={false}
      // enforceFocus={!selectingArea}
    >
      <Modal.Header closeButton={!exporting}>
        <Modal.Title>
          <FaPrint /> <Text k="mainMenu.mapToDocumentExport" />
        </Modal.Title>
        <ManualHeaderButton chapter="map-export" />
      </Modal.Header>

      <Modal.Body>
        {result ? (
          <>
            <p className="fs-5">
              <Text m={mtde} k="ready" /> — {result.file.suggestedName} (
              {formatSize(result.file.blob.size)})
            </p>

            <ShareCreditsAlert
              prompt={<Text m={mtde} k="readyCredits" />}
              credits={credits.map(({ def, name }) => ({ name, url: def.url }))}
              noneReported={
                !result.file.reported && <Text m={mtde} k="readyCreditsNone" />
              }
              unknown={{
                label: <Text m={mtde} k="readyUnknownSources" />,
                codes: result.file.unresolved,
              }}
            />
          </>
        ) : (
          <>
            <OfflineAlert />

            <fieldset disabled={exporting}>
              <Form.Group>
                <Form.Label className="d-block">
                  <Text m={mtde} k="area" />
                </Form.Label>

                <MapAreaToggle
                  area={area}
                  onSelectVisible={() => setArea('visible')}
                  onSelectArea={startSelecting}
                />
              </Form.Group>

              <ExportLayersField
                backgrounds={backgrounds}
                background={shownBackground}
                onBackgroundChange={handleBackgroundChange}
                baseMap={baseMap}
                onBaseMapChange={handleBaseMapChange}
                buildings={buildings}
                onBuildingsChange={handleBuildingsChange}
                layers={layers}
                onToggleLayer={toggleLayer}
                premiumAt={backgroundPremiumAt}
              />

              <div className="mt-3">
                <OutsideCoverageAlert
                  mapDef={backgroundDef}
                  bbox={bbox}
                  active={show && !result}
                />
              </div>

              <fieldset className="mt-3 border rounded p-3">
                <legend>
                  <Text m={mtde} k="mapDataTitle" />
                </legend>

                <ExportablesSelector
                  value={exportables}
                  available={availableExportables}
                  onChange={setExportables}
                />

                <DataLayerStyleFields
                  disabled={exportables.length < 2}
                  glow={glow}
                  onGlowChange={(value) => updateSettings({ glow: value })}
                  glowColor={glowColor}
                  onGlowColorChange={(value) =>
                    updateSettings({ glowColor: value })
                  }
                  glowWidth={glowWidth}
                  onGlowWidthChange={handleGlowWidthChange}
                  invalidGlowWidth={invalidGlowWidth}
                  labelColor={labelColor}
                  onLabelColorChange={(value) =>
                    updateSettings({ labelColor: value })
                  }
                  labelSize={labelSize}
                  onLabelSizeChange={handleLabelSizeChange}
                  invalidLabelSize={invalidLabelSize}
                  labelWeight={labelWeight}
                  onLabelWeightChange={handleLabelWeightChange}
                  invalidLabelWeight={invalidLabelWeight}
                  customLayerOrder={customLayerOrder}
                  onCustomLayerOrderChange={handleCustomLayerOrderChange}
                />
              </fieldset>

              <PrintSizeFields
                draft={printDraft}
                onDraftChange={setPrintDraft}
                dpi={scale}
                onDpiChange={handleDpiChange}
                result={printResult}
                bbox={bbox ?? null}
                limits={PRINT_LIMITS}
                background={backgroundZooms}
                premium={premium}
                mapPremiumFromZoom={MAP_PREMIUM_FROM_ZOOM}
              />

              <MapDecorationsField
                scaleBar={scaleBar}
                northArrow={northArrow}
                attribution={attributionEnabled}
                logo={logoEnabled}
                legend={legendEnabled}
                onChange={handleDecorationsChange}
              />

              <div className="d-flex flex-wrap align-items-end gap-2">
                <Form.Group className="mt-3">
                  <Form.Label className="d-block">
                    {' '}
                    <Text m={mtde} k="format" />
                  </Form.Label>

                  <FitToggleButtonGroup
                    type="radio"
                    name="exportFormat"
                    value={format}
                    onChange={(value: Format) =>
                      updateSettings({ format: value })
                    }
                  >
                    {FormatSchema.options.map((fmt) => (
                      <ToggleButton
                        key={fmt}
                        id={`exportFormat-${fmt}`}
                        value={fmt}
                        variant="outline-primary"
                        disabled={
                          !opaqueAllowed && OPAQUE_FORMATS.includes(fmt)
                        }
                      >
                        {fmt.toUpperCase()}
                      </ToggleButton>
                    ))}
                  </FitToggleButtonGroup>
                </Form.Group>

                {(webp || qualityKey) && (
                  <Form.Group className="w-auto mt-2">
                    <Form.Label>
                      <Text m={mtde} k="quality" />
                    </Form.Label>

                    <InputGroup>
                      {/* Plain buttons rather than a nested `ToggleButtonGroup`:
                          a `btn-check` input would take the input group's
                          `:first-child` seam rules off the button beside it. */}
                      {webp && (
                        <>
                          <Button
                            variant="outline-primary"
                            active={lossless}
                            aria-pressed={lossless}
                            onClick={handleLosslessClick}
                          >
                            <Text m={mtde} k="lossless" />
                          </Button>

                          <Button
                            variant="outline-primary"
                            active={!lossless}
                            aria-pressed={!lossless}
                            onClick={handleLossyClick}
                          >
                            <Text m={mtde} k="lossy" />
                          </Button>
                        </>
                      )}

                      {qualityKey && (
                        <Form.Control
                          type="number"
                          value={quality}
                          min={0}
                          max={100}
                          step={5}
                          // Three digits plus the control's own chrome —
                          // padding, border, spinner. Both overrides are
                          // needed: an input group grows its control, and
                          // `index.css` floors one at 100px.
                          className="flex-grow-0"
                          style={{ width: 'calc(3ch + 3rem)', minWidth: 0 }}
                          isInvalid={invalidQuality}
                          onChange={handleQualityChange}
                        />
                      )}
                    </InputGroup>
                  </Form.Group>
                )}
              </div>

              {webp &&
                print &&
                Math.max(
                  // the legend panel is at most the map's width
                  print.px.width * (legendEnabled ? 2 : 1),
                  print.px.height,
                ) > WEBP_MAX_SIDE && (
                  <Form.Text className="d-block text-warning">
                    <Text m={mtde} k="webpTooLarge" />
                  </Form.Text>
                )}
            </fieldset>
          </>
        )}
      </Modal.Body>

      <FmModalFooter>
        {result ? (
          <SplitButton
            variant="primary"
            showLabel
            icon={<FaDownload />}
            label={m?.general.save}
            onClick={handleSave}
            items={[
              {
                icon: <FaExternalLinkAlt />,
                label: mtde?.openInNewTab,
                onSelect: handleOpen,
                // A `blob:` document runs on this page's origin, and SVG is the
                // one export format that can carry script. Saving it is safe;
                // viewing it here would not be.
                disabled: format === 'svg',
              },
              {
                icon: <FaCopy />,
                label: mtde?.copyCredits,
                onSelect: handleCopyCredits,
                disabled: !creditsText,
              },
            ]}
          />
        ) : (
          <FmFooterButton
            disabled={
              !online ||
              backgroundPending ||
              exporting ||
              !print ||
              (!premium && print.zoom >= MAP_PREMIUM_FROM_ZOOM) ||
              invalidQuality ||
              (!opaqueAllowed && OPAQUE_FORMATS.includes(format)) ||
              (!baseMap &&
                !buildings &&
                !groundCover &&
                layers.length === 0 &&
                !exportables &&
                !backgroundDef) ||
              invalidGlowWidth ||
              invalidLabelWeight ||
              invalidLabelSize
            }
            onClick={handleExport}
            icon={
              exporting ? (
                <Spinner as="span" size="sm" role="status" />
              ) : (
                <FaDownload />
              )
            }
            label={m?.general.export}
          />
        )}

        {result && (
          <FmFooterButton
            variant="dark"
            onClick={handleBack}
            icon={<FaChevronLeft />}
            label={m?.general.back}
          />
        )}

        {exporting ? (
          <FmFooterButton
            variant="dark"
            onClick={handleCancel}
            icon={<FaTimes />}
            label={m?.general.cancel}
          />
        ) : (
          <FmDismissButton label={m?.general.close} onClick={handleClose} />
        )}
      </FmModalFooter>
    </Modal>
  );
}
