import { useMessages } from '@features/l10n/l10nInjector.js';
import { ensureCompassPermission } from '@features/location/ensureCompassPermission.js';
import { mapEngine } from '@features/map/mapEngine.js';
import {
  type MapViewState,
  mapRefocus,
  mapSetLocalPrefs,
} from '@features/map/model/actions.js';
import { steppedZoom } from '@features/map/zoomStep.js';
import { useMapLayersPanel } from '@features/mapSettings/mapLayersPanelStore.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { Toolbar } from '@shared/components/Toolbar.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  toggleFullscreen,
  useFullscreen,
} from '@shared/hooks/useFullscreen.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import clsx from 'clsx';
import { type ReactElement, useCallback } from 'react';
import { Button, ButtonGroup, Spinner } from 'react-bootstrap';
import {
  FaCube,
  FaLayerGroup,
  FaMinus,
  FaPlus,
  FaRegDotCircle,
} from 'react-icons/fa';
import { RiFullscreenExitLine, RiFullscreenLine } from 'react-icons/ri';
import { useDispatch } from 'react-redux';
import { toggleLocate } from '../store/actions.js';
import {
  armedModeSelector,
  mapModeSelector,
  pickingModeSelector,
} from '../store/selectors.js';
import classes from './MapControls.module.css';
import { MapManageButton } from './MapManageButton.js';
import { MapSwitchButton } from './MapSwitchButton.js';

export function MapControls(): ReactElement | null {
  // The zoom buttons read Leaflet's live min/max zoom, which follows the
  // attached layers — a change the compiler cannot see, so a memoized toolbar
  // keeps a button greyed out after a layer swap.
  'use no memo';

  const m = useMessages();

  const dispatch = useDispatch();

  const zoom = useAppSelector((state) => state.map.zoom);

  const terrain3d = useAppSelector((state) => state.map.terrain3d);

  const embedFeatures = useAppSelector((state) => state.main.embedFeatures);

  const locate = useAppSelector((state) => state.location.locate);

  const locating = useAppSelector((state) => state.location.locating);

  const followingMe = useAppSelector(
    (state) => state.map.gpsTracked && state.map.followedDevice === null,
  );

  const headingSource = useAppSelector(
    (state) => state.locationSettings.headingSource,
  );

  const location = useAppSelector((state) => state.location.location);

  const pickingMode = useAppSelector(pickingModeSelector);

  // while picking a photo position or drawing a map-area rectangle, the map
  // switcher is restricted to plain layer switching — managing maps is out of
  // the way of the pick
  const restrictToMapSwitching =
    pickingMode === 'gallery-position' || pickingMode === 'map-area';

  // A preview puts the earlier layers back when it ends, so it allows no switch.
  const previewing = pickingMode === 'map-library-preview';

  // Main hides the layers panel in a map mode.
  const inMode = useAppSelector(mapModeSelector);

  // Joining, cutting or moving a feature: managing maps is out of the way.
  const armed = useAppSelector(armedModeSelector);

  const handleLocateClick = useCallback(() => {
    // Locating on but not following — the user panned away from the position,
    // or the map follows a device. Pressing the button then means "take me
    // back", not "stop locating"; only a press while following turns it off.
    if (locate && !followingMe) {
      dispatch(
        mapRefocus({
          ...(location && { lat: location.lat, lon: location.lon }),
          gpsTracked: true,
          followedDevice: null,
        }),
      );

      return;
    }

    // iOS forgets the orientation grant between page loads while the preference
    // survives, so a stored compass choice needs a gesture to revive it; this is
    // the earliest one that means "I want to be located".
    if (!locate && headingSource === 'compass') {
      ensureCompassPermission(dispatch);
    }

    dispatch(toggleLocate(undefined));
  }, [dispatch, followingMe, headingSource, locate, location]);

  const onMapRefocus = useCallback(
    (changes: Partial<MapViewState>) => {
      dispatch(mapRefocus(changes));
    },
    [dispatch],
  );

  // The map's own limits, kept by the store for either map engine.
  const maxZoom = useAppSelector((state) => state.map.maxZoom);

  const layersPanel = useMapLayersPanel();

  const fullscreen = useFullscreen();

  return (
    // No top margin: only the wrapped credits button sits above, with its own.
    <Toolbar className="mx-2 mb-2">
      {!previewing &&
        (!window.fmEmbedded || !embedFeatures.includes('noMapSwitch')) && (
          <>
            <MapSwitchButton />

            {!inMode && (
              <LongPressTooltip label={m?.mapLayers.layersPanel} kbd=".">
                {({ props }) => (
                  <Button
                    variant={layersPanel.attention ? 'primary' : 'secondary'}
                    className={clsx(layersPanel.attention && classes.attention)}
                    active={layersPanel.open}
                    onClick={() => layersPanel.setOpen(!layersPanel.open)}
                    {...props}
                  >
                    <FaLayerGroup />
                  </Button>
                )}
              </LongPressTooltip>
            )}
          </>
        )}

      {mapEngine === 'maplibre' && (
        <LongPressTooltip label={m?.main.terrain3d}>
          {({ props }) => (
            <Button
              variant="secondary"
              active={terrain3d}
              aria-pressed={terrain3d}
              onClick={() => {
                if (!terrain3d) {
                  trackMatomo(['trackEvent', 'Map', 'terrain3d']);
                }

                dispatch(mapSetLocalPrefs({ terrain3d: !terrain3d }));
              }}
              {...props}
            >
              <FaCube />
            </Button>
          )}
        </LongPressTooltip>
      )}

      <ButtonGroup>
        <LongPressTooltip label={m?.main.zoomIn}>
          {({ props }) => (
            <Button
              variant="secondary"
              onClick={() => {
                onMapRefocus({ zoom: steppedZoom(zoom, 1) });
              }}
              disabled={zoom >= maxZoom}
              {...props}
            >
              <FaPlus />
            </Button>
          )}
        </LongPressTooltip>

        <LongPressTooltip label={m?.main.zoomOut}>
          {({ props }) => (
            <Button
              variant="secondary"
              onClick={() => {
                onMapRefocus({ zoom: steppedZoom(zoom, -1) });
              }}
              disabled={zoom <= 0}
              {...props}
            >
              <FaMinus />
            </Button>
          )}
        </LongPressTooltip>
      </ButtonGroup>

      {(!window.fmEmbedded || !embedFeatures.includes('noLocateMe')) && (
        <LongPressTooltip label={m?.main.locateMe}>
          {({ props }) => (
            <Button
              onClick={handleLocateClick}
              active={locate}
              variant={followingMe ? 'warning' : 'secondary'}
              {...props}
            >
              {locating ? (
                <Spinner animation="border" size="sm" />
              ) : (
                <FaRegDotCircle />
              )}
            </Button>
          )}
        </LongPressTooltip>
      )}

      {/* Elsewhere it is in the main menu, which an embed lacks. */}
      {window.fmEmbedded && fullscreen.available && (
        <LongPressTooltip
          label={
            fullscreen.active
              ? m?.general.exitFullscreen
              : m?.general.fullscreen
          }
        >
          {({ props }) => (
            <Button variant="secondary" onClick={toggleFullscreen} {...props}>
              {fullscreen.active ? (
                <RiFullscreenExitLine />
              ) : (
                <RiFullscreenLine />
              )}
            </Button>
          )}
        </LongPressTooltip>
      )}

      {/* Last, being the one button that leads away from the map rather than
          acting on it. Never in an embed: the layer table, the custom maps and
          the caches behind it belong to the visitor's own account and browser,
          not to the page the map is embedded in. */}
      {!window.fmEmbedded &&
        !restrictToMapSwitching &&
        !previewing &&
        !armed && <MapManageButton />}
    </Toolbar>
  );
}
