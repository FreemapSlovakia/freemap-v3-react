import { embedShowsSelector } from '@app/store/embedPolicy.js';
import { noteMapMoved } from '@app/url/urlUpdating.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { ensureCompassPermission } from '@features/location/ensureCompassPermission.js';
import { useLowestZoom } from '@features/map/lowestZoom.js';
import { getMapController } from '@features/map/mapController.js';
import { mapRefocus } from '@features/map/model/actions.js';
import { effectiveZoomSnap } from '@features/map/model/zoomSnap.js';
import { restingLowestZoom } from '@features/map/zoomGrid.js';
import { useMapLayersPanel } from '@features/mapSettings/mapLayersPanelStore.js';
import { GlyphMarker } from '@shared/components/GlyphMarker.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { Toolbar } from '@shared/components/Toolbar.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  toggleFullscreen,
  useFullscreen,
} from '@shared/hooks/useFullscreen.js';
import clsx from 'clsx';
import { type ReactElement, useCallback } from 'react';
import { Button, ButtonGroup, Spinner } from 'react-bootstrap';
import {
  FaEyeSlash,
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
import { MapViewButton } from './MapViewButton.js';

export function MapControls(): ReactElement | null {
  const m = useMessages();

  const dispatch = useDispatch();

  const zoom = useAppSelector((state) => state.map.zoom);

  const mapSwitchShown = useAppSelector(embedShowsSelector('mapSwitch'));

  const locateMeShown = useAppSelector(embedShowsSelector('locateMe'));

  const fullscreenShown = useAppSelector(embedShowsSelector('fullscreen'));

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
      noteMapMoved();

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

  // The map's own limits, as the store keeps them.
  const maxZoom = useAppSelector((state) => state.map.maxZoom);

  const lowestZoom = useLowestZoom();

  const lowestZoomSnap = useAppSelector((state) =>
    effectiveZoomSnap({ ...state.map, zoom: lowestZoom }),
  );

  const minZoom = restingLowestZoom(lowestZoom, lowestZoomSnap);

  const layersPanel = useMapLayersPanel();

  // Hidden one by one in the panel; the gear warns of ⇧D.
  const someHidden = useAppSelector(
    (state) => state.map.hiddenFeatures.length > 0,
  );

  const fullscreen = useFullscreen();

  return (
    // No top margin: only the wrapped credits button sits above, with its own.
    <Toolbar className="mx-2 mb-2">
      {!previewing && mapSwitchShown && (
        <>
          <MapSwitchButton />

          {/* An embed's switcher only swaps maps; the panel manages the visitor's. */}
          {!inMode && !window.fmEmbedded && (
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

                  {someHidden && (
                    <GlyphMarker hint={m?.mapLayers.hiddenLayersWarning}>
                      <FaEyeSlash />
                    </GlyphMarker>
                  )}
                </Button>
              )}
            </LongPressTooltip>
          )}
        </>
      )}

      <MapViewButton />

      <ButtonGroup>
        <LongPressTooltip label={m?.main.zoomIn}>
          {({ props }) => (
            <Button
              variant="secondary"
              onClick={() => {
                getMapController()?.stepZoom(1);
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
                getMapController()?.stepZoom(-1);
              }}
              disabled={zoom <= minZoom + 1e-6}
              {...props}
            >
              <FaMinus />
            </Button>
          )}
        </LongPressTooltip>
      </ButtonGroup>

      {locateMeShown && (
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
      {window.fmEmbedded && fullscreenShown && fullscreen.available && (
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
