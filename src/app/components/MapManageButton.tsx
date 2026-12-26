import { browseCacheStatsRequested } from '@features/cachedMaps/model/actions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { BRIGHTNESS_STEPS } from '@features/map/brightness.js';
import {
  mapSetFeaturesHidden,
  mapSetLocalPrefs,
} from '@features/map/model/actions.js';
import { anyFeatureDrawn } from '@features/mapSettings/mapFeatureCounts.js';
import { Checkbox } from '@shared/components/Checkbox.js';
import { Chord } from '@shared/components/Chord.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { GlyphMarker } from '@shared/components/GlyphMarker.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { OnlineOnlyItem } from '@shared/components/OnlineOnlyItem.js';
import { formatSize } from '@shared/formatSize.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useCanSaveSettings } from '@shared/hooks/useCanSaveSettings.js';
import {
  modalMenuItemProps,
  useMenuHandler,
} from '@shared/hooks/useMenuHandler.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { trackOnCommit } from '@shared/trackOnCommit.js';
import type { ReactElement } from 'react';
import { ButtonGroup, Dropdown, Form } from 'react-bootstrap';
import { BiWifiOff } from 'react-icons/bi';
import {
  FaChartArea,
  FaCog,
  FaDatabase,
  FaEyeSlash,
  FaLayerGroup,
  FaSlidersH,
} from 'react-icons/fa';
import { MdBrightness6 } from 'react-icons/md';
import { useDispatch } from 'react-redux';

const trackBrightness = trackOnCommit('brightness');

/**
 * Everything about the maps other than which one is shown: the layer and
 * custom-map editors, the offline copies, and the rendering preferences. Its
 * own button beside the map switcher, so switching a map stays one tap.
 */
export function MapManageButton(): ReactElement {
  const m = useMessages();

  const canSaveSettings = useCanSaveSettings();

  const cachedMaps = useAppSelector((state) => state.map.cachedMaps);

  const cachedMapsTotalSize = cachedMaps.reduce(
    (sum, cm) => sum + cm.sizeBytes,
    0,
  );

  const browseCacheSize = useAppSelector(
    (state) => state.cachedMaps.browseStats?.bytes ?? 0,
  );

  const brightness = useAppSelector((state) => state.map.brightness);

  const hidden = useAppSelector((state) => state.map.featuresHidden);

  // Not on an empty map: the warning would be about nothing.
  const featuresHidden = useAppSelector(
    (state) => state.map.featuresHidden && anyFeatureDrawn(state),
  );

  const dispatch = useDispatch();

  const { handleSelect, menuShown, handleMenuToggle } = useMenuHandler();

  return (
    <Dropdown
      show={menuShown}
      drop="up-centered"
      onSelect={handleSelect}
      autoClose="outside"
      onToggle={(nextShow) => {
        if (nextShow) {
          dispatch(browseCacheStatsRequested());
        }

        handleMenuToggle(nextShow);
      }}
      as={ButtonGroup}
    >
      <LongPressTooltip label={m?.mapLayers.settings}>
        {({ props }) => (
          <Dropdown.Toggle
            bsPrefix="fm-dropdown-toggle-nocaret"
            variant="secondary"
            {...props}
          >
            <FaCog />

            {featuresHidden && (
              <GlyphMarker hint={m?.mapLayers.interactiveLayerWarning}>
                <FaEyeSlash />
              </GlyphMarker>
            )}
          </Dropdown.Toggle>
        )}
      </LongPressTooltip>

      <FmDropdownMenu>
        <OnlineOnlyItem
          offline={!canSaveSettings}
          {...modalMenuItemProps('map-manager')}
        >
          <FaLayerGroup />
          <MenuLabel>
            <Text k="mapLayers.mapManager" />
          </MenuLabel>
          <MenuGutter>
            <Chord modal="map-manager" />
          </MenuGutter>
        </OnlineOnlyItem>

        <Dropdown.Divider />

        <Dropdown.Item {...modalMenuItemProps('offline-maps')}>
          <BiWifiOff />
          <MenuLabel>
            <Text k="mapLayers.offlineMaps" />
          </MenuLabel>
          {cachedMapsTotalSize > 0 && (
            <span>· {formatSize(cachedMapsTotalSize)}</span>
          )}
          <MenuGutter>
            <Chord modal="offline-maps" />
          </MenuGutter>
        </Dropdown.Item>

        <Dropdown.Item {...modalMenuItemProps('browse-cache')}>
          <FaDatabase />
          <MenuLabel>
            <Text k="mapLayers.browseCache" />
          </MenuLabel>
          {browseCacheSize > 0 && <span>· {formatSize(browseCacheSize)}</span>}
          <MenuGutter>
            <Chord modal="browse-cache" />
          </MenuGutter>
        </Dropdown.Item>

        <Dropdown.Divider />

        <Dropdown.Item {...modalMenuItemProps('map-preferences')}>
          <FaSlidersH />
          <MenuLabel>
            <Text k="mapLayers.preferences" />
          </MenuLabel>
          <MenuGutter>
            <Chord modal="map-preferences" />
          </MenuGutter>
        </Dropdown.Item>

        <Dropdown.Item {...modalMenuItemProps('elevation-settings')}>
          <FaChartArea />
          <MenuLabel>
            <Text k="elevationChart.settings" />
          </MenuLabel>
          <MenuGutter>
            <Chord modal="elevation-settings" />
          </MenuGutter>
        </Dropdown.Item>

        <Dropdown.Divider />

        <Dropdown.Item
          as="button"
          onClick={() => {
            if (!hidden) {
              trackMatomo(['trackEvent', 'MapSettings', 'hideFeatures']);
            }

            dispatch(mapSetFeaturesHidden(!hidden));
          }}
        >
          <Checkbox value={!hidden} />
          <MenuLabel>
            <Text k="mapLayers.showFeatures" />
          </MenuLabel>
          <MenuGutter>
            <kbd>shift</kbd> <kbd>d</kbd>
          </MenuGutter>
        </Dropdown.Item>

        <Dropdown.ItemText className="d-flex align-items-center gap-2">
          <MdBrightness6 />

          <span className="text-truncate">
            <Text k="mapLayers.brightness" />
          </span>

          {/* Centred, as the map comes; darker to the left, lighter to the right. */}
          <Form.Range
            min={-BRIGHTNESS_STEPS}
            max={BRIGHTNESS_STEPS}
            step={1}
            value={brightness}
            onChange={(e) => {
              const step = Number(e.currentTarget.value);

              dispatch(mapSetLocalPrefs({ brightness: step }));
            }}
            ref={trackBrightness}
            className="flex-grow-1 flex-shrink-0 w-auto"
            style={{ minWidth: '6rem' }}
          />
        </Dropdown.ItemText>
      </FmDropdownMenu>
    </Dropdown>
  );
}
