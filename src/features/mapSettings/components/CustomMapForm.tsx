import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { mapEngine } from '@features/map/mapEngine.js';
import {
  CATEGORY_GROUPS,
  type CategoryGroup,
  categoryGroup,
} from '@features/mapLibrary/filters.js';
import { CUSTOM_MAP_ICONS } from '@shared/components/CustomMapGlyph.js';
import { HintMark } from '@shared/components/HintMark.js';
import { IconPicker } from '@shared/components/IconPicker.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDirtyForm, useDirtySince } from '@shared/hooks/useDirtyForm.js';
import { useModelChangeHandlers } from '@shared/hooks/useModelChangeHandlers.js';
import type { CustomLayerDef } from '@shared/mapDefinitions.js';
import { type Layer, wms } from '@shared/wms.js';
import clsx from 'clsx';
import {
  type ChangeEvent,
  type ReactElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Button,
  ButtonGroup,
  Col,
  Form,
  Row,
  Spinner,
  ToggleButton,
} from 'react-bootstrap';
import {
  capabilitiesUrl,
  type ProbeResult,
  probe,
  sampleTileUrls,
} from '../corsProbe.js';
import { useMapSettingsMessages } from '../translations/useMapSettingsMessages.js';
import classes from './CustomMapForm.module.css';
import {
  type CustomMapTechnology,
  CustomMapTypeField,
} from './CustomMapTypeField.js';
import { WmsLayerTree } from './WmsLayerTree.js';

type Props = {
  type: string;
  value?: CustomLayerDef;
  onChange: (value?: CustomLayerDef) => void;
};

type Model = {
  name: string;
  category: CategoryGroup;
  iconSpec?: string;
  url: string;
  minZoom: string;
  maxNativeZoom: string;
  layer: 'base' | 'overlay';
  /** Kept as stored, not edited: the map's default place in the stack. */
  zIndex?: number;
  scaleWithDpi: boolean;
  extraScales: string[];
  technology: CustomMapTechnology;
  /** A WMS map's default layers, drawn until its setup ticks others. */
  layers: string[];
  tiled: boolean;
  /** Read from the capabilities rather than typed, so it has no field. */
  bbox?: [number, number, number, number];
};

/** Ground resolution of zoom 0 at the equator, in metres per pixel. */
const ZOOM_0_RESOLUTION = 156543.03392804097;

/** The pixel size a WMS scale denominator is defined against, in metres. */
const WMS_PIXEL_SIZE = 0.00028;

const URL_RE = /^https?:\/\/\w+/;

function flatten(layers: Layer[]): Layer[] {
  return layers.flatMap((layer) => [layer, ...flatten(layer.children)]);
}

/**
 * The smallest zoom at which a layer is still drawn: a WMS declares the widest
 * scale it renders at as `MaxScaleDenominator`, and asking for anything wider
 * returns an empty image, which is indistinguishable from a broken layer. The
 * scale a zoom level works out to depends on the latitude it is read at, so the
 * answer holds for where the map currently is rather than for the equator.
 */
function minZoomForSelection(
  layers: Layer[],
  selected: string[],
  lat: number,
): number {
  const flat = flatten(layers);

  const resolution = ZOOM_0_RESOLUTION * Math.cos((lat * Math.PI) / 180);

  const zooms = flat
    .filter((layer) => layer.name && selected.includes(layer.name))
    .map((layer) =>
      layer.maxScale
        ? Math.max(
            0,
            Math.ceil(
              Math.log2(resolution / (WMS_PIXEL_SIZE * layer.maxScale)),
            ),
          )
        : 0,
    );

  // The map is only blank while every one of the chosen layers is.
  return zooms.length ? Math.min(...zooms) : 0;
}

/** The area the chosen layers cover between them, as [west, south, east, north]. */
function bboxForSelection(
  layers: Layer[],
  selected: string[],
): [number, number, number, number] | undefined {
  const matched = flatten(layers).filter(
    (layer) => layer.name && selected.includes(layer.name) && layer.bbox,
  );

  const boxes = matched.flatMap((layer) => (layer.bbox ? [layer.bbox] : []));

  // Only when every one of them declares an area: a layer that doesn't may
  // cover ground the others leave out, and a box short of the coverage would
  // have the map offer to fly away from a layer that is drawing. Counted by
  // name, since one may appear at more than one place in the tree.
  const covered = new Set(matched.map((layer) => layer.name));

  return boxes.length && covered.size === selected.length
    ? [
        Math.min(...boxes.map((b) => b[0])),
        Math.min(...boxes.map((b) => b[1])),
        Math.max(...boxes.map((b) => b[2])),
        Math.max(...boxes.map((b) => b[3])),
      ]
    : undefined;
}

function valueToModel(value?: CustomLayerDef): Model {
  return {
    url: value?.url ?? '',
    name: value?.name ?? '',
    category: categoryGroup(value?.category),
    iconSpec: value?.iconSpec,
    minZoom: value?.minZoom === undefined ? '' : value.minZoom.toString(),
    maxNativeZoom:
      value && 'maxNativeZoom' in value && value.maxNativeZoom !== undefined
        ? value.maxNativeZoom.toString()
        : '',
    layer: value?.layer ?? 'base',
    zIndex: value && 'zIndex' in value ? value.zIndex : undefined,
    scaleWithDpi:
      value && 'scaleWithDpi' in value && value.scaleWithDpi
        ? value.scaleWithDpi
        : false,
    extraScales:
      value && 'extraScales' in value && value.extraScales
        ? value.extraScales.map((a) => a.toString())
        : [],
    layers: value && 'layers' in value && value.layers ? value.layers : [],
    tiled: value && 'tiled' in value && value.tiled ? value.tiled : false,
    bbox: value?.bbox,
    technology: value?.technology ?? 'tile',
  };
}

export function CustomMapForm({ type, value, onChange }: Props): ReactElement {
  const [model, setModel] = useState<Model>(() => valueToModel(value));

  // The fields, not what they report: a map without a URL reports nothing.
  useDirtyForm(useDirtySince(model));

  const localVersion = useRef(0);

  const externalVersion = useRef(0);

  const incrementVersion = useRef(() => {
    localVersion.current++;
  });

  const setModelWithVersion = useCallback((updater: (prev: Model) => Model) => {
    incrementVersion.current();

    setModel(updater);
  }, []);

  const handlers = useModelChangeHandlers(setModelWithVersion);

  const handleIconSelect = (iconSpec: string | undefined) => {
    setModelWithVersion((model) => ({ ...model, iconSpec }));
  };

  useEffect(() => {
    if (!value || externalVersion.current < localVersion.current) {
      return;
    }

    const newModel = valueToModel(value);

    setModel((model) => {
      const changed =
        model.name !== newModel.name ||
        model.category !== newModel.category ||
        model.iconSpec !== newModel.iconSpec ||
        model.url !== newModel.url ||
        model.minZoom !== newModel.minZoom ||
        model.maxNativeZoom !== newModel.maxNativeZoom ||
        model.zIndex !== newModel.zIndex ||
        model.scaleWithDpi !== newModel.scaleWithDpi ||
        model.extraScales.join('|') !== newModel.extraScales.join('|') ||
        model.technology !== newModel.technology ||
        model.tiled !== newModel.tiled ||
        model.bbox?.join(',') !== newModel.bbox?.join(',') ||
        model.layer !== newModel.layer;

      if (changed) {
        externalVersion.current++;

        return newModel;
      }

      return model;
    });
  }, [value]);

  useEffect(() => {
    const minZoom = model.minZoom ? parseInt(model.minZoom, 10) : undefined;

    if (minZoom !== undefined && Number.isNaN(minZoom)) {
      return;
    }

    const maxNativeZoom = model.maxNativeZoom
      ? parseInt(model.maxNativeZoom, 10)
      : undefined;

    if (maxNativeZoom !== undefined && Number.isNaN(maxNativeZoom)) {
      return;
    }

    if (!model.url) {
      onChange(undefined);

      return;
    }

    const common = {
      type,
      name: model.name,
      category: model.category === 'other' ? undefined : model.category,
      iconSpec: model.iconSpec,
      layer: model.layer,
      zIndex: model.zIndex,
    };

    switch (model.technology) {
      case 'tile':
        onChange({
          ...common,
          technology: 'tile',
          url: model.url,
          minZoom,
          maxNativeZoom,
          scaleWithDpi: model.scaleWithDpi,
          extraScales: model.extraScales
            .map((a) => parseInt(a, 10))
            .filter((a) => !Number.isNaN(a)),
        });

        break;
      case 'wms':
        onChange({
          ...common,
          technology: 'wms',
          url: model.url,
          minZoom,
          maxNativeZoom,
          layers: model.layers,
          tiled: model.tiled,
          // Read from the capabilities, so it goes no further than the
          // technology that has any: switching to another must not leave a
          // WMS's coverage describing a worldwide tile layer.
          bbox: model.bbox,
        });

        break;
      case 'maplibre':
        onChange({
          ...common,
          technology: 'maplibre',
          url: model.url,
          minZoom,
        });

        break;
    }
  }, [type, model, onChange]);

  const m = useMessages();

  const msm = useMapSettingsMessages();

  const [wmsLayersFetchError, setWmsLayersFetchError] = useState<string>();

  const [layersTree, setLayersTree] = useState<Layer[]>();

  const lat = useAppSelector((state) => state.map.lat);

  /** Whether Min Zoom is the user's to keep rather than the form's to fill. */
  const minZoomTouched = useRef(model.minZoom !== '');

  const handleMinZoomChange = (e: ChangeEvent<HTMLInputElement>) => {
    minZoomTouched.current = true;

    handlers.minZoom(e);
  };

  const [loadingLayers, setLoadingLayers] = useState(false);

  // Only what has been typed can be wrong; the field opens empty for a new map.
  const invalidUrl = model.url !== '' && !URL_RE.test(model.url);

  const lon = useAppSelector((state) => state.map.lon);

  const zoom = useAppSelector((state) => state.map.zoom);

  const [probed, setProbed] = useState<ProbeResult>();

  // A sample of the map's images: an error or no answer is worth saying, and so
  // is no CORS, which MapLibre needs to draw them (Leaflet's <img> doesn't) and
  // which a custom map can't get round, as the API proxies the catalog's only.
  // The view only places the sample tile; moving the map asks nothing anew.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    setProbed(undefined);

    if (!model.url || invalidUrl) {
      return;
    }

    const urls =
      model.technology === 'tile'
        ? sampleTileUrls(
            model.url,
            { lat, lon, zoom },
            parseInt(model.minZoom, 10) || undefined,
            parseInt(model.maxNativeZoom, 10) || undefined,
          )
        : model.technology === 'wms'
          ? [capabilitiesUrl(model.url) ?? []].flat()
          : [];

    if (!urls.length) {
      return;
    }

    const ac = new AbortController();

    // Once typing pauses, not per keystroke.
    const timer = setTimeout(() => {
      probe(urls, ac.signal).then(
        (result) => setProbed(result),
        () => {},
      );
    }, 800);

    return () => {
      clearTimeout(timer);

      ac.abort();
    };
  }, [
    model.technology,
    model.url,
    model.minZoom,
    model.maxNativeZoom,
    invalidUrl,
  ]);

  const handleLoadLayersClick = () => {
    setLoadingLayers(true);

    wms(model.url)
      .then(
        ({ layersTree, title }) => {
          setLayersTree(layersTree);

          // What the capabilities decide — the coverage, and the zoom below
          // which nothing is drawn — is taken for the layers already chosen
          // too. A map saved before the server was ever asked would otherwise
          // keep neither until its layers were picked over again.
          const zoom = minZoomForSelection(layersTree, model.layers, lat);

          setModel({
            ...model,
            name: model.name || title,
            bbox: bboxForSelection(layersTree, model.layers),
            minZoom: minZoomTouched.current
              ? model.minZoom
              : zoom
                ? String(zoom)
                : '',
          });
        },
        (err) => setWmsLayersFetchError(String(err)),
      )
      .finally(() => {
        setLoadingLayers(false);
      });
  };

  const handleLayersChange = (next: string[]) => {
    setModel((model) => {
      const zoom = minZoomForSelection(layersTree ?? [], next, lat);

      const bbox = bboxForSelection(layersTree ?? [], next);

      // Offered rather than imposed: the suggestion follows the selection —
      // dropping the layer that produced it must not leave the next one
      // hidden below a limit it never had — but a field the user has been at,
      // including one they cleared on purpose, is theirs from then on.
      return {
        ...model,
        layers: next,
        bbox,
        minZoom: minZoomTouched.current
          ? model.minZoom
          : zoom
            ? String(zoom)
            : '',
      };
    });
  };

  const layerField = (
    <div className="d-flex gap-3 mt-3">
      <Form.Group>
        <Form.Label className="d-block">
          <Text k="mapLayers.layer.layer" />
        </Form.Label>

        <ButtonGroup>
          {(['base', 'overlay'] as const).map((layer) => (
            <ToggleButton
              key={layer}
              id={`layer-${layer}`}
              type="radio"
              name="layer"
              variant="outline-primary"
              value={layer}
              checked={model.layer === layer}
              onChange={() =>
                setModelWithVersion((model) => ({ ...model, layer }))
              }
            >
              <Text k={`mapLayers.layer.${layer}`} />
            </ToggleButton>
          ))}
        </ButtonGroup>
      </Form.Group>
    </div>
  );

  return (
    <div>
      <div className="d-flex gap-2 align-items-end">
        <Form.Group controlId="name" className="flex-grow-1 min-w-0">
          <Form.Label
            className={clsx('d-flex', 'align-items-end', classes.gridSpan)}
          >
            <Text k="general.name" />
          </Form.Label>

          <Form.Control
            className={classes.gridSpan}
            type="text"
            value={model.name}
            onChange={handlers.name}
          />
        </Form.Group>

        <Form.Group>
          <Form.Label className="d-block" htmlFor="customMapIcon">
            <Text k="general.icon" />
          </Form.Label>

          <IconPicker
            id="customMapIcon"
            selected={model.iconSpec}
            onSelect={handleIconSelect}
            placeholder={CUSTOM_MAP_ICONS[model.technology]}
          />
        </Form.Group>
      </div>

      <CustomMapTypeField
        value={model.technology}
        onChange={(technology) =>
          setModelWithVersion((model) => ({ ...model, technology }))
        }
      />

      <Form.Group controlId="category" className="mt-3">
        <Form.Label>
          <Text m={msm} k="filters.category" />
        </Form.Label>

        <Form.Select value={model.category} onChange={handlers.category}>
          {CATEGORY_GROUPS.map((category) => (
            <option key={category} value={category}>
              {msm?.filters[category]}
            </option>
          ))}
        </Form.Select>
      </Form.Group>

      <Form.Group controlId="url" className="mt-3">
        <Form.Label className="required">
          <Text k="mapLayers.url" />
        </Form.Label>

        <Form.Control
          className={classes.gridSpan}
          type="text"
          value={model.url}
          isInvalid={invalidUrl}
          onChange={handlers.url}
        />

        <Form.Control.Feedback type="invalid">
          <Text k="general.invalidUrl" />
        </Form.Control.Feedback>
      </Form.Group>

      {probed &&
        probed.kind !== 'ok' &&
        (probed.kind !== 'noCors' || mapEngine === 'maplibre') && (
          <Alert className={clsx('mt-3', classes.gridSpan)} variant="warning">
            <Text m={msm}>
              {(msm) =>
                probed.kind === 'noCors'
                  ? msm.customMapNoCors
                  : probed.kind === 'status'
                    ? probed.status === 404 && model.technology === 'tile'
                      ? msm.customMapNotFound
                      : msm.customMapStatus(probed.status)
                    : msm.customMapUnreachable
              }
            </Text>
          </Alert>
        )}

      {model.technology === 'wms' && (
        <>
          <Button
            className={clsx('mt-3', classes.gridSpan)}
            onClick={handleLoadLayersClick}
            disabled={!URL_RE.test(model.url) || loadingLayers}
          >
            <Spinner className="invisible" size="sm" />

            <span className="mx-2">
              <Text k="mapLayers.loadWmsLayers" />
            </span>

            <Spinner
              className={loadingLayers ? 'visible' : 'invisible'}
              size="sm"
            />
          </Button>

          {wmsLayersFetchError && (
            <Alert className={clsx('mt-3', classes.gridSpan)} variant="danger">
              {wmsLayersFetchError}
            </Alert>
          )}

          <WmsLayerTree
            className={clsx('mt-3', classes.gridSpan)}
            style={{ maxHeight: '400px' }}
            layers={layersTree}
            selected={model.layers}
            onChange={handleLayersChange}
          />
        </>
      )}

      {/* Min/Max zoom */}

      {/* Halves rather than two natural widths: the labels differ in
              length, so natural ones leave a gap after the shorter field.
              End-aligned, since the longer label wraps to two lines. */}
      <Row className="align-items-end gx-3">
        <Col xs={12} sm={6}>
          <Form.Group controlId="minZoom" className="mt-3">
            <Form.Label>
              <Text k="mapLayers.minZoom" />
            </Form.Label>

            <Form.Control
              type="number"
              min={0}
              value={model.minZoom}
              onChange={handleMinZoomChange}
            />
          </Form.Group>
        </Col>

        <Col xs={12} sm={6}>
          <Form.Group controlId="maxNativeZoom" className="mt-3">
            <Form.Label>
              <Text k="mapLayers.maxNativeZoom" />
            </Form.Label>

            <Form.Control
              type="number"
              min={0}
              value={model.maxNativeZoom}
              onChange={handlers.maxNativeZoom}
            />
          </Form.Group>
        </Col>
      </Row>

      {/* Extra scales + checkbox */}
      {model.technology === 'tile' && (
        <div className="mt-3">
          <Form.Label>
            <Text k="mapLayers.extraScales" />
          </Form.Label>

          <div className="d-flex gap-2 flex-wrap">
            {model.technology === 'tile' &&
              [...model.extraScales, ''].map((a, i) => (
                <Form.Control
                  style={{ width: '4rem' }}
                  key={i}
                  type="number"
                  min={1}
                  step={1}
                  value={a}
                  onChange={(e) => {
                    const extraScales = [...model.extraScales];
                    extraScales[i] = e.currentTarget.value;
                    setModel((model) => ({
                      ...model,
                      extraScales: extraScales.filter(Boolean),
                    }));
                  }}
                />
              ))}
          </div>
        </div>
      )}

      {/* A WMS is always asked for the display's own density. */}
      {model.technology !== 'wms' && (
        <Form.Check
          className="mt-3"
          id="chk-scale-dpi"
          label={m?.mapLayers.scaleWithDpi}
          checked={model.scaleWithDpi}
          onChange={handlers.scaleWithDpi}
        />
      )}

      {model.technology === 'wms' && (
        <div className="mt-3 d-flex">
          <Form.Check
            id="chk-tiled"
            label={m?.mapLayers.tiled}
            checked={model.tiled}
            onChange={handlers.tiled}
          />

          <HintMark hint={m?.mapLayers.tiledHelp} />
        </div>
      )}

      {layerField}
    </div>
  );
}
