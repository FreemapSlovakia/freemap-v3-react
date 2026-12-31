import { DrawMenuItems } from '@features/dataViewer/components/DrawMenuItems.js';
import { LoadedFeatureMenuItems } from '@features/dataViewer/components/LoadedFeatureMenuItems.js';
import { SelectedLineMenuItems } from '@features/dataViewer/components/SelectedLineMenuItems.js';
import { DrawMenuPlace } from '@features/dataViewer/drawMenuPlace.js';
import { handleOf } from '@features/dataViewer/vertexHandle.js';
import { Text } from '@features/l10n/Text.js';
import {
  type MapContextMenuEvent,
  type MapFeature,
  onMapController,
} from '@features/map/mapController.js';
import { ObjectMenuItems } from '@features/objects/components/ObjectMenuItems.js';
import { OpenHereItems } from '@features/objects/components/OpenHereItems.js';
import { useOpenInExternalAppMessages } from '@features/openInExternalApp/translations/useOpenInExternalAppMessages.js';
import { ChangeTransportSubmenu } from '@features/routePlanner/components/ChangeTransportSubmenu.js';
import { RouteFeatureMenuItems } from '@features/routePlanner/components/RouteFeatureMenuItems.js';
import { RouteMenuPlace } from '@features/routePlanner/components/RouteMenuPlace.js';
import { RoutePlanMenuItems } from '@features/routePlanner/components/RoutePlanMenuItems.js';
import { RouteTransportSubmenu } from '@features/routePlanner/components/RouteTransportSubmenu.js';
import { ResultMenuItems } from '@features/search/components/ResultMenuItems.js';
import { DeviceMenuItems } from '@features/tracking/components/DeviceMenuItems.js';
import type { Modifier, Obj } from '@popperjs/core';
import type { UseDropdownMenuOptions } from '@restart/ui/DropdownMenu';
import { LocationActionItems } from '@shared/components/LocationActionItems.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { MenuPortal } from '@shared/components/MenuPortal.js';
import { SubmenuHeader } from '@shared/components/SubmenuHeader.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useMenuHandler } from '@shared/hooks/useMenuHandler.js';
import { useScrollClasses } from '@shared/hooks/useScrollClasses.js';
import clsx from 'clsx';
import {
  type ReactElement,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaChevronRight, FaExternalLinkAlt, FaMapPin } from 'react-icons/fa';
import {
  activeMapToolSelector,
  drawingLineSelector,
  mapModeSelector,
  routePlannerPickModeSelector,
} from '../store/selectors.js';
import classes from './MapContextMenu.module.css';
import {
  type MenuMode,
  type MenuSection,
  menuSections,
  menuTargetOf,
} from './mapMenu.js';

const initialState = {
  x: 0,
  y: 0,
  lat: 0,
  lon: 0,
  unwrapped: { lat: 0, lon: 0 },
  feature: undefined as MapFeature | undefined,
  takesClick: false,
};

// this modifier somehow fixes menu
const fixFlashingModifier: Partial<Modifier<'fixFlashing', Obj>> = {
  name: 'fixFlashing',
  phase: 'afterMain',
  enabled: true,
  effect() {},
};

// center the menu vertically on the clicked point and leave an 8px gap for the
// arrow "ear", and `gap` more for a dot at the point
const offsetModifier = (gap: number): Partial<Modifier<'offset', Obj>> => ({
  name: 'offset',
  options: {
    offset: ({ popper }: { popper: { height: number } }) => [
      -popper.height / 2,
      8 + gap,
    ],
  },
});

/** Of the dot shown where the menu is snapped to a line. */
const SNAP_RADIUS = 7;

// right, else left; where neither has room, it stays right and
// preventOverflow pushes it over the point
const flipModifier: Partial<Modifier<'flip', Obj>> = {
  name: 'flip',
  options: {
    fallbackPlacements: ['left-start'],
    flipVariations: false,
    altAxis: false,
    padding: 8, // as preventOverflow's, or it pushes the menu onto the point
  },
};

const preventOverflowModifier: Partial<Modifier<'preventOverflow', Obj>> = {
  name: 'preventOverflow',
  options: { padding: 8, altAxis: true, tether: false },
};

// The menu is centered on the point, so it must be placed again when its
// content (a submenu) changes its height.
const resizeModifier: Partial<Modifier<'fmResize', Obj>> = {
  name: 'fmResize',
  enabled: true,
  phase: 'write',
  effect({ state, instance }) {
    const ro = new ResizeObserver(() => instance.update());

    ro.observe(state.elements.popper);

    return () => ro.disconnect();
  },
};

// place the ear so it points at the clicked point, hidden where the menu
// covers it; react-bootstrap doesn't apply popper's own arrow styles, so we
// compute the offset from popper's rects and write it onto our element ourselves
function createArrowModifier(
  arrowRef: RefObject<HTMLSpanElement | null>,
): Modifier<'fmArrow', Obj> {
  return {
    name: 'fmArrow',
    enabled: true,
    phase: 'write',
    fn({ state }) {
      const arrow = arrowRef.current;

      const offsets = state.modifiersData['popperOffsets'] as
        | { x: number; y: number }
        | undefined;

      if (!arrow || !offsets) {
        return;
      }

      const { reference, popper } = state.rects;

      const size = 16; // ear base length
      const pad = 12; // keep the ear off the rounded corners

      const y = Math.max(
        pad,
        Math.min(reference.y - offsets.y, popper.height - pad),
      );

      // TODO: near the viewport's top/bottom edge the point can fall past the
      // clamp, and the ear then points beside it
      arrow.style.top = `${y - size / 2}px`;

      arrow.hidden =
        reference.x > offsets.x && reference.x < offsets.x + popper.width;
    },
  };
}

export function MapContextMenu(): ReactElement {
  const oeam = useOpenInExternalAppMessages();

  const [contextMenu, setContextMenu] = useState(initialState);

  const arrowRef = useRef<HTMLSpanElement>(null);

  const { lat, lon, unwrapped, feature, takesClick } = contextMenu;

  // The selected shape's handle goes as the pointer leaves for the menu.
  const snapped = Boolean(feature?.onLine || handleOf(feature));

  // Rebuilt every render so its identity changes: right-clicking elsewhere while
  // the menu stays open fires no show-transition, so popper only re-reads the
  // moved toggle when the config (a fresh arrow-modifier closure) changes,
  // busting react-bootstrap's deep-equal modifier memo.
  const popperConfig: UseDropdownMenuOptions['popperConfig'] = {
    modifiers: [
      fixFlashingModifier,
      offsetModifier(snapped ? SNAP_RADIUS : 0),
      preventOverflowModifier,
      resizeModifier,
      flipModifier,
      createArrowModifier(arrowRef),
    ],
  };

  const toggleRef = useRef<HTMLButtonElement>(null);

  const inMode = useAppSelector(mapModeSelector);

  const { handleSelect, menuShown, handleMenuToggle, closeMenu, submenu } =
    useMenuHandler({
      at: { lat: contextMenu.lat, lon: contextMenu.lon },
      includePoint: true,
    });

  // The map mounted now, and the next one after it.
  useEffect(() => {
    function handleContextMenu({
      point,
      at,
      unwrapped,
      event,
      feature,
      takesClick,
    }: MapContextMenuEvent) {
      // Also in a map mode, or the browser's own menu shows.
      event.preventDefault();

      if (inMode) {
        return false;
      }

      // A right-click/long-press fires no click, so other open dropdowns never
      // see an outside click. Synthesize one on <html>: it reaches the root-close
      // listeners on `document` while staying out of reach of React and the map,
      // whose handlers sit on descendants.
      document.documentElement.dispatchEvent(
        new MouseEvent('click', { bubbles: true }),
      );

      closeMenu();

      handleMenuToggle(true);

      setContextMenu({
        x: point.x,
        y: point.y,
        lat: at.lat,
        lon: at.lon,
        unwrapped,
        feature,
        takesClick,
      });

      return true;
    }

    return onMapController((controller) =>
      controller.onContextMenu(handleContextMenu),
    );
  }, [closeMenu, handleMenuToggle, inMode]);

  // Its arrow points at a spot on screen, which a pan, zoom or rotation moves
  // the place away from. On the app's own move, as GPS following makes with every
  // fix, the menu goes with the place while that stays in view.
  useEffect(() => {
    if (!menuShown) {
      return;
    }

    return onMapController((controller) =>
      controller.onMove((byGesture) => {
        if (byGesture || !controller.isVisible({ lat, lon })) {
          closeMenu();

          return;
        }

        const { x, y } = controller.toPoint({ lat, lon });

        setContextMenu((prev) => ({ ...prev, x, y }));
      }),
    );
  }, [menuShown, closeMenu, lat, lon]);

  // Its items start tools and functions a map mode keeps away.
  useEffect(() => {
    if (inMode) {
      closeMenu();
    }
  }, [inMode, closeMenu]);

  const loadedFeatures = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const routePoints = useAppSelector((state) => state.routePlanner.points);

  // It knows its feature by index, which Delete or an undo may give to another.
  // biome-ignore lint/correctness/useExhaustiveDependencies: their change is the point
  useEffect(() => {
    closeMenu();
  }, [loadedFeatures, routePoints, closeMenu]);

  useEffect(() => {
    if (menuShown) {
      toggleRef.current?.focus();
    }
  }, [menuShown]);

  const drawing = useAppSelector(drawingLineSelector);

  const planning = useAppSelector(activeMapToolSelector) === 'route-planner';

  const picking = useAppSelector(routePlannerPickModeSelector) !== null;

  const mode: MenuMode = window.fmEmbedded
    ? 'embedded'
    : drawing
      ? 'drawing'
      : planning
        ? picking
          ? 'planning'
          : 'planner-idle'
        : 'free';

  const target = menuTargetOf(feature);

  const sections = menuSections(mode, target);

  const has = (section: MenuSection) => sections.includes(section);

  const at = { lat, lon };

  const on = { feature, onAct: closeMenu };

  const sc = useScrollClasses('vertical');

  return (
    <>
      {menuShown && has('draw') && (
        <DrawMenuPlace at={unwrapped} feature={feature} />
      )}

      {menuShown && has('plan') && <RouteMenuPlace at={at} feature={feature} />}

      {menuShown && snapped && (
        <span
          className={classes.snap}
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
            width: 2 * SNAP_RADIUS,
            height: 2 * SNAP_RADIUS,
            backgroundColor: SELECTION_COLOR,
          }}
        />
      )}

      <Dropdown
        drop="end"
        show={menuShown}
        onToggle={handleMenuToggle}
        onSelect={handleSelect}
        autoClose="outside"
      >
        <Dropdown.Toggle
          bsPrefix="fm-dropdown-toggle-nocaret"
          ref={toggleRef}
          style={{
            width: 0,
            height: 0,
            margin: 0,
            padding: 0,
            border: 0,
            position: 'absolute',
            left: contextMenu.x,
            top: contextMenu.y,
            pointerEvents: 'none',
          }}
        />

        <MenuPortal>
          <Dropdown.Menu
            className={clsx('fm-dropdown-with-scroller', classes.menu)}
            popperConfig={popperConfig}
          >
            <span ref={arrowRef} className={classes.arrow} />

            {/* the viewport less the 8px margins and the menu's border */}
            <div
              className="fm-menu-scroller"
              ref={sc}
              style={{ maxHeight: 'calc(100dvh - 18px)' }}
            >
              <div />

              {submenu === 'transport' && has('plan') ? (
                <RouteTransportSubmenu
                  at={at}
                  feature={feature}
                  onAct={closeMenu}
                />
              ) : (submenu === 'routeTransport' ||
                  submenu === 'segmentTransport') &&
                has('route') ? (
                <ChangeTransportSubmenu
                  of={submenu === 'routeTransport' ? 'route' : 'segment'}
                  {...on}
                />
              ) : submenu === 'place' ? (
                <>
                  <SubmenuHeader
                    icon={<FaMapPin />}
                    title={<Text k="mapCtxMenu.thisPlace" />}
                  />

                  <LocationActionItems lat={lat} lon={lon} onAct={closeMenu} />
                </>
              ) : submenu === 'openExternally' ? (
                <>
                  <SubmenuHeader
                    icon={<FaExternalLinkAlt />}
                    title={oeam?.openIn}
                  />

                  <OpenHereItems at={at} {...on} />
                </>
              ) : (
                <>
                  {has('draw') && (
                    <DrawMenuItems
                      at={unwrapped}
                      takesClick={takesClick}
                      {...on}
                    />
                  )}

                  {has('selected-shape') && (
                    <SelectedLineMenuItems at={unwrapped} {...on} />
                  )}

                  {has('loaded') && <LoadedFeatureMenuItems at={at} {...on} />}

                  {has('route') && <RouteFeatureMenuItems {...on} />}

                  {has('result') && <ResultMenuItems {...on} />}

                  {has('object') && <ObjectMenuItems {...on} />}

                  {has('device') && <DeviceMenuItems {...on} />}

                  {has('plan') && (
                    <>
                      <Dropdown.Header>
                        <Text k="tools.routePlanner" />
                      </Dropdown.Header>

                      <RoutePlanMenuItems
                        at={at}
                        takesClick={takesClick}
                        {...on}
                      />
                    </>
                  )}

                  {has('place') ? (
                    <>
                      <LocationActionItems
                        lat={lat}
                        lon={lon}
                        onAct={closeMenu}
                      />

                      {has('open-in') && <Dropdown.Divider />}
                    </>
                  ) : (
                    <>
                      {(has('draw') || has('plan')) && <Dropdown.Divider />}

                      <Dropdown.Item as="button" eventKey="submenu-place">
                        <FaMapPin />
                        <MenuLabel>
                          <Text k="mapCtxMenu.thisPlace" />
                        </MenuLabel>
                        <MenuGutter>
                          <FaChevronRight />
                        </MenuGutter>
                      </Dropdown.Item>
                    </>
                  )}

                  {has('open-in') && (
                    <Dropdown.Item
                      as="button"
                      eventKey="submenu-openExternally"
                    >
                      <FaExternalLinkAlt />
                      <MenuLabel>
                        <Text m={oeam} k="openIn" />
                      </MenuLabel>
                      <MenuGutter>
                        <FaChevronRight />
                      </MenuGutter>
                    </Dropdown.Item>
                  )}
                </>
              )}
            </div>
          </Dropdown.Menu>
        </MenuPortal>
      </Dropdown>
    </>
  );
}
