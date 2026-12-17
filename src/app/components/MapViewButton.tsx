import { noteMapMoved } from '@app/url/urlUpdating.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  getMapController,
  onMapController,
} from '@features/map/mapController.js';
import {
  setCompassTurning,
  setMapDragging,
} from '@features/map/maplibre/overlays/dragState.js';
import { mapRefocus, mapSetLocalPrefs } from '@features/map/model/actions.js';
import { showIn3d } from '@features/map/showIn3d.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { trackOnCommit } from '@shared/trackOnCommit.js';
import clsx from 'clsx';
import { type PointerEvent, type ReactElement, useEffect, useRef } from 'react';
import {
  Button,
  ButtonGroup,
  Dropdown,
  Form,
  ToggleButton,
} from 'react-bootstrap';
import {
  FaGem,
  FaGlobeEurope,
  FaLocationArrow,
  FaMountain,
} from 'react-icons/fa';
import { GoArrowDownRight } from 'react-icons/go';
import { MdHeight } from 'react-icons/md';
import { useDispatch } from 'react-redux';

const trackExaggeration = trackOnCommit('terrain3dExaggeration');

const MODELS = ['none', 'dtm', 'dsm-dtm'] as const;

/**
 * Keeps the compass's needle on north and lying back as the map is tilted, on
 * every frame of a move: set on the element itself, not through the store,
 * which learns the view only as a move ends.
 */
function compassRef(el: HTMLSpanElement | null) {
  if (!el) {
    return;
  }

  let off: (() => void) | undefined;

  // A new map is followed instead.
  const unsubscribe = onMapController((controller) => {
    off?.();

    const update = () => {
      // The icon points north-east; the tilt is capped, as edge-on it vanishes.
      // Turned about the glyph's own centre, moved onto the button's.
      el.style.transform = `translate(-6.5%, 6.5%) perspective(2em) rotateX(${Math.min(controller.pitch(), 60)}deg) rotate(${-45 - controller.bearing()}deg)`;
    };

    update();

    off = controller.onMove(update);
  });

  return () => {
    unsubscribe();

    off?.();
  };
}

/**
 * The compass, turning north, laying the map flat and, once flat, tilting it
 * into 3D; and in its menu how the map is drawn: the globe, the relief a
 * tilted map stands on (none, the terrain or the surface) and how much its
 * heights are exaggerated, each applied as it is changed.
 */
export function MapViewButton(): ReactElement {
  const m = useMessages();

  const dispatch = useDispatch();

  const bearing = useAppSelector((state) => state.map.bearing);

  const pitch = useAppSelector((state) => state.map.pitch);

  const globe = useAppSelector((state) => state.map.globe);

  const model = useAppSelector((state) => state.map.terrain3dModel);

  const exaggeration = useAppSelector(
    (state) => state.map.terrain3dExaggeration,
  );

  // The surface is offered where Slovakia is in view (or the view isn't
  // known), and kept while chosen.
  const showsSurface = useAppSelector(
    (state) =>
      model === 'dsm-dtm' ||
      !state.map.countries ||
      state.map.countries.includes('sk'),
  );

  // undefined when the user is already premium
  const becomePremium = useBecomePremium();

  const prm = usePremiumMessages();

  const compassDrag = useCompassDrag();

  const nf = useNumberFormat({
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  // The relief is free down to a zoom only, which its look doesn't tell.
  const offersPremium =
    becomePremium !== undefined && pitch !== 0 && model !== 'none';

  return (
    <Dropdown as={ButtonGroup} drop="up-centered" autoClose="outside">
      <LongPressTooltip
        label={
          bearing !== 0
            ? m?.main.resetNorth
            : pitch !== 0
              ? m?.main.layFlat
              : m?.main.showIn3d
        }
        hint={m?.main.compassDrag}
      >
        {({ props }) => (
          <Button
            variant="secondary"
            // Or the browser takes a finger's drag for its own and cancels it.
            style={{ touchAction: 'none' }}
            onPointerDown={compassDrag.down}
            onPointerMove={compassDrag.move}
            onPointerUp={compassDrag.up}
            onPointerCancel={compassDrag.up}
            // North first, keeping the tilt; once north-up, flat; from there,
            // 3D. Not after a drag, whose release clicks.
            onClick={() => {
              if (compassDrag.takeDragged()) {
                return;
              }

              noteMapMoved();

              if (bearing !== 0) {
                trackMatomo(['trackEvent', 'Map', 'resetNorth']);

                dispatch(mapRefocus({ bearing: 0 }));
              } else if (pitch !== 0) {
                trackMatomo(['trackEvent', 'Map', 'layFlat']);

                dispatch(mapRefocus({ pitch: 0 }));
              } else {
                trackMatomo(['trackEvent', 'Map', 'showIn3d']);

                for (const action of showIn3d({
                  pitch,
                  terrain3dModel: model,
                })) {
                  dispatch(action);
                }
              }
            }}
            {...props}
            className={clsx(offersPremium && 'pe-1 border-end-0 fm-btn-joined')}
          >
            {/* Its needle points where north is, lying back as the map is
                tilted, frame by frame (`compassRef`). */}
            <span
              ref={compassRef}
              className="d-inline-block"
              // The arrow's centre of area, up and right of its box's.
              style={{ transformOrigin: '56.5% 43.5%' }}
            >
              <FaLocationArrow />
            </span>
          </Button>
        )}
      </LongPressTooltip>

      {offersPremium && (
        <LongPressTooltip
          label={
            <>
              {prm?.detailedTerrain3d} {prm?.clickToActivate}
            </>
          }
        >
          {({ props }) => (
            <Button
              variant="secondary"
              onClick={(e) => {
                trackMatomo(['trackEvent', 'Premium', 'open', 'terrain3d']);

                becomePremium(e);
              }}
              {...props}
              className="fm-btn-joined border-start-0 ps-1"
            >
              <FaGem className="text-warning" />
            </Button>
          )}
        </LongPressTooltip>
      )}

      <Dropdown.Toggle split variant="secondary" />

      <FmDropdownMenu>
        {/* Each label above its control, as the panorama settings have it. */}
        <Dropdown.ItemText className="d-flex flex-column gap-3">
          <div className="d-flex align-items-center gap-2">
            <FaGlobeEurope />

            <Form.Check
              id="chk-globe-menu"
              className="mb-0"
              label={m?.mapLayers.globe}
              checked={globe}
              onChange={(e) => {
                const on = e.currentTarget.checked;

                if (on) {
                  trackMatomo(['trackEvent', 'MapSettings', 'globe']);
                }

                dispatch(mapSetLocalPrefs({ globe: on }));
              }}
            />
          </div>

          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <FaMountain />

              <Text k="mapLayers.terrain3dModel" />

              {becomePremium && <PremiumGem hint={prm?.detailedTerrain3d} />}
            </div>

            <ButtonGroup size="sm" className="d-flex">
              {MODELS.filter(
                (value) => value !== 'dsm-dtm' || showsSurface,
              ).map((value) => (
                <LongPressTooltip
                  key={value}
                  label={
                    value === 'none'
                      ? m?.mapLayers.terrain3dModelNoneHint
                      : value === 'dtm'
                        ? m?.mapLayers.terrain3dModelTerrainHint
                        : m?.mapLayers.terrain3dModelSurfaceHint
                  }
                >
                  {({ props }) => (
                    <ToggleButton
                      id={`terrain3dModel-menu-${value}`}
                      type="radio"
                      name="terrain3dModel-menu"
                      variant="outline-primary"
                      className="text-nowrap flex-grow-1"
                      value={value}
                      checked={model === value}
                      onChange={() => {
                        trackMatomo([
                          'trackEvent',
                          'MapSettings',
                          'terrain3dModel',
                          value,
                        ]);

                        dispatch(mapSetLocalPrefs({ terrain3dModel: value }));
                      }}
                      {...props}
                    >
                      {value === 'none' ? (
                        <Text k="mapLayers.terrain3dModelNone" />
                      ) : (
                        <>
                          {value === 'dsm-dtm' && (
                            <>
                              <Text k="mapLayers.terrain3dModelSurface" />{' '}
                              <GoArrowDownRight />{' '}
                            </>
                          )}
                          <Text k="mapLayers.terrain3dModelTerrain" />
                        </>
                      )}
                    </ToggleButton>
                  )}
                </LongPressTooltip>
              ))}
            </ButtonGroup>
          </div>

          <div>
            <div className="d-flex align-items-center gap-2">
              <MdHeight />

              <Text k="mapLayers.terrain3dExaggeration" />

              <strong className="ms-auto">{nf.format(exaggeration)}×</strong>
            </div>

            <Form.Range
              min={0}
              max={5}
              step={0.1}
              value={exaggeration}
              // No relief to exaggerate.
              disabled={model === 'none'}
              onChange={(e) =>
                dispatch(
                  mapSetLocalPrefs({
                    terrain3dExaggeration: Number(e.currentTarget.value),
                  }),
                )
              }
              ref={trackExaggeration}
            />
          </div>
        </Dropdown.ItemText>
      </FmDropdownMenu>
    </Dropdown>
  );
}

/** Travel that tells a drag of the compass from a click on it. */
const DRAG_SLOP_PX = 3;

/** Degrees of tilt per pixel the pointer moves up, as MapLibre's compass. */
const PITCH_PER_PX = 0.5;

/** Degrees of turn per pixel the pointer moves sideways. */
const BEARING_PER_PX = 1;

/**
 * Dragging the compass turns the map as the pointer moves sideways and tilts
 * it as it moves up or down, as MapLibre's own compass does; the store hears
 * the view as the drag ends. Not by the angle swept about the centre, which a
 * press near it swings wildly.
 */
function useCompassDrag() {
  const state = useRef<{
    last: { x: number; y: number };
    from: { x: number; y: number };
    dragged: boolean;
  } | null>(null);

  // Whether the press just ended was a drag, which its click must ignore.
  const draggedRef = useRef(false);

  // Unmounted mid-drag, no release comes to let the map sync again.
  useEffect(
    () => () => {
      if (state.current?.dragged) {
        setMapDragging(false);

        setCompassTurning(false);
      }
    },
    [],
  );

  return {
    down(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) {
        return;
      }

      e.currentTarget.setPointerCapture(e.pointerId);

      draggedRef.current = false;

      const at = { x: e.clientX, y: e.clientY };

      state.current = { last: at, from: at, dragged: false };
    },

    move(e: PointerEvent<HTMLElement>) {
      const drag = state.current;

      const controller = getMapController();

      if (!drag || !controller) {
        return;
      }

      const at = { x: e.clientX, y: e.clientY };

      if (
        !drag.dragged &&
        Math.hypot(at.x - drag.from.x, at.y - drag.from.y) < DRAG_SLOP_PX
      ) {
        return;
      }

      drag.dragged = true;

      setMapDragging(true);

      setCompassTurning(true);

      controller.turn({
        bearing: controller.bearing() - (at.x - drag.last.x) * BEARING_PER_PX,
        pitch: controller.pitch() - (at.y - drag.last.y) * PITCH_PER_PX,
      });

      drag.last = at;
    },

    up() {
      const drag = state.current;

      state.current = null;

      if (drag?.dragged) {
        draggedRef.current = true;

        setMapDragging(false);

        setCompassTurning(false);

        // The map synced nothing mid-drag (`handleMoveEnd`); this move does.
        const controller = getMapController();

        controller?.turn({
          bearing: controller.bearing(),
          pitch: controller.pitch(),
        });
      }
    },

    /** Whether this click is a drag's release; told once, as a key clicks too. */
    takeDragged() {
      const dragged = draggedRef.current;

      draggedRef.current = false;

      return dragged;
    },
  };
}
