import { Text } from '@features/l10n/Text.js';
import type { ExportableMap } from '@features/offlineMapExport/model/useExportableMaps.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import {
  MapLayerItem,
  type MapLayerItemDef,
} from '@shared/components/MapLayerItem.js';
import { SelectToggle } from '@shared/components/SelectToggle.js';
import { sameMinWidthPopperConfig } from '@shared/fixedPopperConfig.js';
import type { ReactElement } from 'react';
import { Dropdown, Form, ToggleButton } from 'react-bootstrap';
import {
  FaBicycle,
  FaBuilding,
  FaHiking,
  FaHorse,
  FaMapSigns,
  FaMountain,
  FaRoad,
  FaSkiing,
  FaTree,
} from 'react-icons/fa';
import { GiHills, GiMountainRoad, GiTreasureMap } from 'react-icons/gi';
import { RxTarget } from 'react-icons/rx';
import {
  EXTRA_LAYERS,
  type ExtraLayer,
  GROUND_COVER_BACKGROUND,
} from '../model/types.js';
import { useMapToDocumentExportMessages } from '../translations/useMapToDocumentExportMessages.js';

const LAYER_ICONS: Record<ExtraLayer, ReactElement> = {
  contours: <RxTarget />,
  shading: <GiHills />,
  hikingTrails: <FaHiking />,
  bicycleTrails: <FaBicycle />,
  skiTrails: <FaSkiing />,
  horseTrails: <FaHorse />,
  sacScale: <FaMountain />,
  mtbScale: <GiMountainRoad />,
  smoothness: <FaRoad />,
  waymarking: <FaMapSigns />,
};

const GROUND_COVER_DEF: MapLayerItemDef = {
  type: GROUND_COVER_BACKGROUND,
  layer: 'base',
  icon: <FaTree />,
};

type Props = {
  backgrounds: ExportableMap[];
  /** A raster map's `type`, `GROUND_COVER_BACKGROUND` or `null`. */
  background: string | null;
  onBackgroundChange: (type: string | null) => void;
  baseMap: boolean;
  onBaseMapChange: (baseMap: boolean) => void;
  buildings: boolean;
  onBuildingsChange: (buildings: boolean) => void;
  layers: ExtraLayer[];
  onToggleLayer: (layer: ExtraLayer) => void;
  /** Whether a background's tiles for the current print are premium ones. */
  premiumAt: (def: ExportableMap) => boolean;
};

export function ExportLayersField({
  backgrounds,
  background,
  onBackgroundChange,
  baseMap,
  onBaseMapChange,
  buildings,
  onBuildingsChange,
  layers,
  onToggleLayer,
  premiumAt,
}: Props): ReactElement {
  const m = useMapToDocumentExportMessages();

  const backgroundDef = backgrounds.find((def) => def.type === background);

  const groundCoverItem = (truncate?: boolean) => (
    <MapLayerItem
      def={GROUND_COVER_DEF}
      label={<Text m={m} k="groundCover" />}
      truncate={truncate}
      noKindMark
    />
  );

  // In the menu a gem repeats down the column, so it steps down there.
  const backgroundItem = (def: ExportableMap, inMenu?: boolean) => (
    <span className="d-inline-flex align-items-center gap-1 mw-100">
      <MapLayerItem def={def} truncate={inMenu} noKindMark />
      {premiumAt(def) && <PremiumGem nested capture quiet={inMenu} />}
    </span>
  );

  return (
    <fieldset className="mt-3 border rounded p-3">
      <legend>
        <Text m={m} k="mapTitle" />
      </legend>

      <Form.Group controlId="exportBackground" className="mb-3">
        <Form.Label>
          <Text m={m} k="background" />
        </Form.Label>

        <Dropdown onSelect={(value) => onBackgroundChange(value || null)}>
          <Dropdown.Toggle as={SelectToggle} className="w-100">
            {backgroundDef ? (
              backgroundItem(backgroundDef)
            ) : background === GROUND_COVER_BACKGROUND ? (
              groundCoverItem()
            ) : (
              <Text m={m} k="noBackground" />
            )}
          </Dropdown.Toggle>

          <FmDropdownMenu popperConfig={sameMinWidthPopperConfig}>
            <Dropdown.Item as="button" type="button" eventKey="">
              <Text m={m} k="noBackground" />
            </Dropdown.Item>

            <Dropdown.Item
              as="button"
              type="button"
              eventKey={GROUND_COVER_BACKGROUND}
            >
              {groundCoverItem(true)}
            </Dropdown.Item>

            {backgrounds.map((def) => (
              <Dropdown.Item
                as="button"
                type="button"
                key={def.type}
                eventKey={def.type}
              >
                {backgroundItem(def, true)}
              </Dropdown.Item>
            ))}
          </FmDropdownMenu>
        </Dropdown>

        {background === null && (
          <Form.Text className="d-block">
            <Text m={m} k="noBackgroundHint" />
          </Form.Text>
        )}
      </Form.Group>

      <Form.Label className="d-block">
        <Text m={m} k="layersTitle" />
      </Form.Label>

      <div className="d-flex flex-wrap gap-2">
        <ToggleButton
          id="exportBaseMap"
          type="checkbox"
          value="baseMap"
          variant="outline-primary"
          className="rounded flex-grow-0"
          checked={baseMap}
          onChange={(e) => onBaseMapChange(e.currentTarget.checked)}
        >
          <GiTreasureMap />
          <Text m={m} k="baseMap" />
        </ToggleButton>

        <ToggleButton
          id="exportBuildings"
          type="checkbox"
          value="buildings"
          variant="outline-primary"
          className="rounded flex-grow-0"
          checked={buildings}
          onChange={(e) => onBuildingsChange(e.currentTarget.checked)}
        >
          <FaBuilding />
          <Text m={m} k="buildings" />
        </ToggleButton>

        {EXTRA_LAYERS.map((layer) => (
          <ToggleButton
            key={layer}
            id={`export-layer-${layer}`}
            type="checkbox"
            value={layer}
            variant="outline-primary"
            className="rounded flex-grow-0"
            checked={layers.includes(layer)}
            onChange={() => onToggleLayer(layer)}
          >
            {LAYER_ICONS[layer]}
            <Text m={m} k={`layers.${layer}`} />
          </ToggleButton>
        ))}
      </div>
    </fieldset>
  );
}
