import { setActiveModal } from '@app/store/actions.js';
import { AccountEmailLink } from '@features/auth/components/AccountEmailLink.js';
import { authInit } from '@features/auth/model/actions.js';
import { CreditsAlert } from '@features/credits/components/CredistAlert.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  DEFAULT_SHADING,
  elevationModelPrefix,
} from '@features/map/model/layerSetup.js';
import { drawnSetupsSelector } from '@features/map/model/selectors.js';
import { MapAreaToggle } from '@features/mapArea/components/MapAreaToggle.js';
import { useMapAreaSelection } from '@features/mapArea/useMapAreaSelection.js';
import {
  drawnTypesSelector,
  integratedLayerDefsSelector,
  resolvedCustomLayersSelector,
} from '@features/mapLibrary/model/selectors.js';
import {
  isOpaqueShading,
  serializeShading,
} from '@features/parameterizedShading/model/Shading.js';
import { premiumTileAuth } from '@features/premium/premium.js';
import { ExperimentalFunction } from '@shared/components/ExperimentalFunction.js';
import {
  FitButtonGroup,
  FitToggleButtonGroup,
} from '@shared/components/FitButtonGroup.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import {
  MapLayerItem,
  type MapLayerItemDef,
} from '@shared/components/MapLayerItem.js';
import { Modal } from '@shared/components/Modal.js';
import { OfflineAlert } from '@shared/components/OfflineAlert.js';
import { SelectToggle } from '@shared/components/SelectToggle.js';
import { useExportPrices } from '@shared/exportPrices.js';
import { sameMinWidthPopperConfig } from '@shared/fixedPopperConfig.js';
import { formatSize } from '@shared/formatSize.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { useTilesSizeEstimate } from '@shared/hooks/useTilesSizeEstimate.js';
import { layerName } from '@shared/layerName.js';
import { SHADING_SOURCE, serverShadingUrl } from '@shared/mapDefinitions.js';
import { exportedLayer } from '@shared/mapLibrary/exportedLayer.js';
import { isInvalidInt } from '@shared/numberValidator.js';
import { countTilesInBbox } from '@shared/tileEnumeration.js';
import { bboxPolygon } from '@turf/bbox-polygon';
import type { BBox } from 'geojson';
import {
  type ReactElement,
  type SubmitEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Dropdown,
  Form,
  InputGroup,
  Spinner,
  ToggleButton,
} from 'react-bootstrap';
import { FaDatabase, FaDownload } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { downloadMap } from '../model/actions.js';
import { useOfflineMapExportMessages } from '../translations/useOfflineMapExportMessages.js';
import { OutsideCoverageAlert } from './OutsideCoverageAlert.js';

// pre-filled upper bound; the layer's own `maxNativeZoom` still caps it
const DEFAULT_MAX_ZOOM = 16;

type ExportableMap = MapLayerItemDef & {
  /** The API's map `type`. */
  exportType: string;
  url: string;
  minZoom?: number;
  maxNativeZoom?: number;
  extraScales?: number[];
  creditsPerMTile: number;
  shading?: { spec: string; opaque: boolean };
};

type Props = { show: boolean };

export default function OfflineMapExportModal({
  show,
}: Props): ReactElement | null {
  const m = useMessages();

  const online = useOnline();

  const ome = useOfflineMapExportMessages();

  const dispatch = useDispatch();

  const close = () => {
    dispatch(setActiveModal(null));
  };

  const user = useAppSelector((state) => state.auth.user);

  const [name, setName] = useState('');

  const [nameChanged, setNameChanged] = useState(false);

  // Where the API sends the link; it refuses an export without one.
  const verifiedEmail = user?.emailVerified ? user.email : null;

  const [minZoom, setMinZoom] = useState('0');

  const [maxZoom, setMaxZoom] = useState('0');

  const {
    area,
    setArea,
    selecting: selectingArea,
    bbox,
    startSelecting,
  } = useMapAreaSelection();

  const layers = useAppSelector(drawnTypesSelector);

  const integratedLayerDefs = useAppSelector(integratedLayerDefsSelector);

  const customLayers = useAppSelector(resolvedCustomLayersSelector);

  const layerSetups = useAppSelector((state) => state.map.layerSetups);

  const drawnSetups = useAppSelector(drawnSetupsSelector);

  const prices = useExportPrices();

  const mapDefs = useMemo((): ExportableMap[] => {
    const tileMaps = integratedLayerDefs.flatMap((layer) => {
      // A layer exported as something else takes that one's tiles, price and
      // countries, whose flags then say what the export covers.
      const exported = exportedLayer(layer, prices);

      return exported
        ? [
            {
              ...exported,
              overlay: layer.layer === 'overlay', // TODO make server understand `layer` property
              url: exported.url.startsWith('//')
                ? `http:${exported.url}`
                : exported.url,
            },
          ]
        : [];
    });

    // The library's and the user's own, each rendered by the terrain service
    // with its own shading.
    const shadingPrice = prices?.[SHADING_SOURCE];

    const shadingMaps = [...integratedLayerDefs, ...customLayers].flatMap(
      (def) => {
        if (
          def.technology !== 'parametricShading' ||
          shadingPrice === undefined
        ) {
          return [];
        }

        // as drawn, a preset's copy included
        const shading =
          drawnSetups[def.type]?.shading ??
          layerSetups[def.type]?.shading ??
          DEFAULT_SHADING;

        const model = (drawnSetups[def.type] ?? layerSetups[def.type])
          ?.elevationModel;

        const opaque = isOpaqueShading(shading);

        return [
          {
            ...def,
            creditsPerMTile: shadingPrice,
            exportType: SHADING_SOURCE,
            url: serverShadingUrl(
              shading,
              opaque ? 'jpeg' : 'png',
              elevationModelPrefix(model),
            ),
            shading: {
              spec: serializeShading(shading),
              opaque,
              ...(model && { model }),
            },
          },
        ];
      },
    );

    return [...tileMaps, ...shadingMaps];
  }, [integratedLayerDefs, customLayers, layerSetups, drawnSetups, prices]);

  const [pickedType, setMapType] = useState<string>();

  // Derived until picked: the maps on the map may still be loading.
  const mapType =
    pickedType ??
    mapDefs.find(
      (mapDef) => mapDef.creditsPerMTile && layers.includes(mapDef.type),
    )?.type ??
    mapDefs[0]?.type ??
    'X';

  const [format, setFormat] = useState('mbtiles');

  const [scale, setScale] = useState('1');

  const mapDef = useMemo(
    () => mapDefs.find((def) => def.type === mapType),
    [mapType, mapDefs],
  );

  // `mapDef` is rebuilt on every body load and layer toggle; defaults apply
  // once per map so they don't overwrite what the user typed.
  const defaultsFor = useRef<string>(undefined);

  useEffect(() => {
    if (!mapDef || defaultsFor.current === mapDef.type) {
      return;
    }

    defaultsFor.current = mapDef.type;

    // scales are per-layer; keeping the previous one would ask for `@3x` tiles
    // the new layer doesn't serve
    setScale('1');

    setMinZoom(String(mapDef.minZoom ?? 0));

    setMaxZoom(
      String(
        Math.max(
          mapDef.minZoom ?? 0,
          Math.min(mapDef.maxNativeZoom ?? Infinity, DEFAULT_MAX_ZOOM),
        ),
      ),
    );
  }, [mapDef]);

  const tileCount = useMemo(() => {
    if (!bbox) {
      return undefined;
    }

    return countTilesInBbox(bbox, Number(minZoom), Number(maxZoom));
  }, [bbox, minZoom, maxZoom]);

  const cnf = useNumberFormat({
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const invalidMinZoom = isInvalidInt(
    minZoom,
    true,
    mapDef?.minZoom ?? 0,
    Math.min(
      mapDef?.maxNativeZoom ?? Infinity,
      parseInt(maxZoom, 10) || Infinity,
    ),
  );

  const invalidMaxZoom = isInvalidInt(
    maxZoom,
    true,
    Math.max(parseInt(minZoom, 10) || 0, mapDef?.minZoom ?? 0),
    mapDef?.maxNativeZoom,
  );

  // the export is rendered server-side at the scale picked here, not at this
  // screen's DPR; `1` means the plain tile URL
  const exportScale = parseInt(scale, 10) || 1;

  // the server gets the `http:` form, but sampling from this page must stay on
  // https or the browser blocks it as mixed content
  const sampleUrl = mapDef?.url.replace(/^http:/, 'https:');

  const { bytes: estimatedSize, sampling } = useTilesSizeEstimate({
    urlTemplate: sampleUrl,
    tileAuth: premiumTileAuth(
      sampleUrl,
      mapDef &&
        'premiumFromZoom' in mapDef &&
        typeof mapDef.premiumFromZoom === 'number'
        ? mapDef.premiumFromZoom
        : undefined,
      user,
    ),
    bbox,
    minZoom: Number(minZoom),
    maxZoom: Number(maxZoom),
    tileCount,
    scale: exportScale === 1 ? undefined : exportScale,
    enabled: show && !invalidMinZoom && !invalidMaxZoom,
  });

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Enter in a field submits the form whatever the button says.
    if (!online || !verifiedEmail) {
      return;
    }

    dispatch(
      downloadMap({
        name,
        map: mapDef?.exportType ?? mapType,
        format,
        maxZoom: parseInt(maxZoom, 10),
        minZoom: parseInt(minZoom, 10),
        scale: parseInt(scale, 10),
        boundary: bboxPolygon(bbox as BBox),
        shading: mapDef?.shading,
      }),
    );
  };

  // refresh user (credits)
  useEffect(() => {
    dispatch(authInit());
  }, [dispatch]);

  const price = (() => {
    const price =
      mapDef && tileCount
        ? Math.ceil((tileCount * mapDef.creditsPerMTile) / 1_000_000)
        : 0;

    return price < 1_000_000_000 ? price : Infinity;
  })();

  const mapDefName = mapDef?.name;

  useEffect(() => {
    setName((name) =>
      name && nameChanged
        ? name
        : (layerName({ type: mapType, name: mapDefName }, m) ?? ''),
    );
  }, [m, mapType, mapDefName, nameChanged]);

  return (
    <Modal
      show={show}
      onHide={close}
      contentClassName="bg-body-tertiary"
      className={selectingArea ? 'd-none' : undefined}
      backdropClassName={selectingArea ? 'd-none' : undefined}
      enforceFocus={!selectingArea}
      scrollable
    >
      <form onSubmit={handleSubmit} className="d-contents">
        <Modal.Header closeButton>
          <Modal.Title>
            <FaDatabase /> <Text k="mainMenu.offlineMapExport" />{' '}
            <ExperimentalFunction />
          </Modal.Title>
          <ManualHeaderButton chapter="offline" />
        </Modal.Header>

        <Modal.Body>
          <OfflineAlert />

          <div>
            <p>
              <strong>
                <Text m={ome} k="usageIntro" />
              </strong>
            </p>
            <ul>
              <li>
                <strong>
                  <Text m={ome} k="usageDesktop" />
                </strong>{' '}
                <a
                  href="https://qgis.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  QGIS
                </a>{' '}
                (Windows/macOS/Linux),{' '}
                <a
                  href="https://www.maptiler.com/desktop/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  MapTiler Desktop
                </a>
              </li>

              <li>
                <strong>
                  <Text m={ome} k="usageAndroid" />
                </strong>{' '}
                <a
                  href="https://play.google.com/store/apps/details?id=menion.android.locus"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Locus Map
                </a>
                ,{' '}
                <a
                  href="https://play.google.com/store/apps/details?id=com.orux.oruxmapsDonate"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OruxMaps
                </a>
                ,{' '}
                <a
                  href="https://play.google.com/store/apps/details?id=com.bodunov.galileo"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Guru Maps
                </a>
                ,{' '}
                <a
                  href="https://play.google.com/store/apps/details?id=net.osmand"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OsmAnd
                </a>
              </li>

              <li>
                <strong>
                  <Text m={ome} k="usageIos" />
                </strong>{' '}
                <a
                  href="https://apps.apple.com/app/guru-maps-offline-maps-gps/id1032458712"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Guru Maps
                </a>
                ,{' '}
                <a
                  href="https://apps.apple.com/app/map-plus/id438868200"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Map Plus
                </a>
                ,{' '}
                <a
                  href="https://apps.apple.com/us/app/osmand-maps-travel-navigate/id934850257"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OsmAnd
                </a>
              </li>

              <li>
                <strong>
                  <Text m={ome} k="usageWeb" />
                </strong>{' '}
                <Text m={ome} k="usageWebLead" />{' '}
                <a
                  href="https://github.com/consbio/mbtileserver"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  mbtileserver
                </a>{' '}
                <Text m={ome} k="usageWebMid" />{' '}
                <a
                  href="https://github.com/maptiler/tileserver-gl"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  TileServer GL
                </a>
                <Text m={ome} k="usageWebTrail" />
              </li>
            </ul>
          </div>

          <CreditsAlert buy price={price} />

          <hr />

          <Form.Group controlId="mapType">
            <Form.Label>
              <Text m={ome} k="map" />
            </Form.Label>

            <Dropdown className="mb-3" onSelect={(value) => setMapType(value!)}>
              <Dropdown.Toggle as={SelectToggle} className="w-100">
                {mapDef ? <MapLayerItem def={mapDef} /> : ome?.unknownMapType}
              </Dropdown.Toggle>

              <FmDropdownMenu popperConfig={sameMinWidthPopperConfig}>
                {mapDefs.map((def) => (
                  <Dropdown.Item
                    as="button"
                    type="button"
                    key={def.type}
                    eventKey={def.type}
                  >
                    <MapLayerItem def={def} truncate />
                  </Dropdown.Item>
                ))}
              </FmDropdownMenu>
            </Dropdown>
          </Form.Group>

          <Form.Group controlId="downloadArea">
            <Form.Label className="d-block">
              <Text m={ome} k="downloadArea" />
            </Form.Label>

            <MapAreaToggle
              className="mb-3"
              area={area}
              onSelectVisible={() => setArea('visible')}
              onSelectArea={startSelecting}
            />
          </Form.Group>

          <OutsideCoverageAlert mapDef={mapDef} bbox={bbox} active={show} />

          <Form.Group controlId="name" className="mb-3">
            <Form.Label>
              <Text m={ome} k="name" />
            </Form.Label>

            <Form.Control
              type="text"
              value={name}
              onChange={(e) => {
                setNameChanged(true);
                setName(e.currentTarget.value);
              }}
            />
          </Form.Group>

          <Form.Group controlId="format" className="mb-3">
            <Form.Label className="d-block">
              <Text m={ome} k="format" />
            </Form.Label>

            <FitButtonGroup>
              <LongPressTooltip label={ome?.formatMbtilesTooltip}>
                {({ props }) => (
                  <ToggleButton
                    id="downloadFormat-mbtiles"
                    type="radio"
                    name="downloadFormat"
                    variant="outline-primary"
                    value="mbtiles"
                    checked={format === 'mbtiles'}
                    onChange={() => setFormat('mbtiles')}
                    {...props}
                  >
                    <Text m={ome} k="formatMbtiles" />
                  </ToggleButton>
                )}
              </LongPressTooltip>

              <LongPressTooltip label={ome?.formatSqlitedbTooltip}>
                {({ props }) => (
                  <ToggleButton
                    id="downloadFormat-sqlitedb"
                    type="radio"
                    name="downloadFormat"
                    variant="outline-primary"
                    value="sqlitedb"
                    checked={format === 'sqlitedb'}
                    onChange={() => setFormat('sqlitedb')}
                    {...props}
                  >
                    <Text m={ome} k="formatSqlitedb" />
                  </ToggleButton>
                )}
              </LongPressTooltip>
            </FitButtonGroup>
          </Form.Group>

          {mapDef && (
            <Form.Group controlId="zoomRange" className="mb-3">
              <Form.Label className="required">
                <Text m={ome} k="zoomRange" />
              </Form.Label>

              <InputGroup>
                <Form.Control
                  type="number"
                  min={mapDef.minZoom ?? 0}
                  max={mapDef.maxNativeZoom}
                  value={minZoom}
                  isInvalid={invalidMinZoom}
                  onChange={(e) => setMinZoom(e.currentTarget.value)}
                />

                <InputGroup.Text>&ndash;</InputGroup.Text>

                <Form.Control
                  type="number"
                  min={mapDef.minZoom ?? 0}
                  max={mapDef.maxNativeZoom}
                  value={maxZoom}
                  isInvalid={invalidMaxZoom}
                  onChange={(e) => setMaxZoom(e.currentTarget.value)}
                />
              </InputGroup>
            </Form.Group>
          )}

          {mapDef?.extraScales && (
            <Form.Group controlId="scale" className="mb-3">
              <Form.Label className="d-block">
                <Text m={ome} k="scale" />
              </Form.Label>

              <FitToggleButtonGroup
                type="radio"
                name="scale"
                value={scale}
                onChange={setScale}
              >
                {[1, ...mapDef.extraScales].map((scale) => (
                  <ToggleButton
                    key={scale}
                    id={`scale-${scale}`}
                    value={String(scale)}
                    variant="outline-primary"
                  >
                    {scale}×
                  </ToggleButton>
                ))}
              </FitToggleButtonGroup>
            </Form.Group>
          )}

          {verifiedEmail ? (
            <div className="mb-3">
              <Text m={ome} k="email" />: <b>{verifiedEmail}</b>
              <Form.Text as="div" className="text-muted">
                <Text m={ome} k="emailInfo" />
              </Form.Text>
            </div>
          ) : (
            // Not before it's known: the modal refreshes the user on open.
            user?.emailVerified !== undefined && (
              <Alert variant="warning">
                <Text m={ome} k="noVerifiedEmail" />{' '}
                <AccountEmailLink>
                  <Text m={ome} k="addVerifiedEmail" />
                </AccountEmailLink>
              </Alert>
            )
          )}
        </Modal.Body>

        <FmModalFooter className="flex-wrap">
          {tileCount !== undefined && mapDef && (
            <div className="w-100 text-end">
              <Text m={ome} k="summaryTiles" />: <b>{cnf.format(tileCount)}</b>
              {estimatedSize !== undefined && (
                <>
                  {' '}
                  ｜ <Text m={ome} k="summarySize" />:{' '}
                  {sampling ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <b>{formatSize(estimatedSize)}</b>
                  )}
                </>
              )}{' '}
              ｜{' '}
              <span
                className={
                  price >= Math.floor(user?.credits ?? 0) ? 'text-danger' : ''
                }
              >
                <Text m={ome}>
                  {(ome) => ome.summaryPrice(<b>{cnf.format(price)}</b>)}
                </Text>
              </span>
            </div>
          )}

          <FmFooterButton
            variant="primary"
            onClick={close}
            type="submit"
            disabled={
              !online ||
              !verifiedEmail ||
              invalidMinZoom ||
              invalidMaxZoom ||
              price >= Math.floor(user?.credits ?? 0)
            }
            icon={<FaDownload />}
            label={m?.general.export}
            kbd="Enter"
          />

          <FmDismissButton label={m?.general.close} onClick={close} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
