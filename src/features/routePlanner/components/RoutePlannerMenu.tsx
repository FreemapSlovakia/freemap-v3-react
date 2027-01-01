import { selectFeature, setActiveModal } from '@app/store/actions.js';
import { useManualAction } from '@features/documents/hooks/useManualAction.js';
import {
  elevationChartClose,
  elevationChartOpen,
} from '@features/elevationChart/model/actions.js';
import { useSavedPlaces } from '@features/homeLocation/useSavedPlaces.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { colorizeModeOptions } from '@shared/colorizers/colorizeModeOptions.js';
import {
  LEGEND_ITEM,
  legendToggleOption,
} from '@shared/colorizers/components/legendToggleOption.js';
import { usePremiumColorizeLock } from '@shared/colorizers/components/usePremiumColorizeLock.js';
import {
  type ColorizingMode,
  ColorizingModeSchema,
  colorizerDetails,
  colorizerNeedsSun,
  colorizers,
  colorizingModes,
} from '@shared/colorizers/index.js';
import { useColorizerMessages } from '@shared/colorizers/translations/useColorizerMessages.js';
import { DeleteButton } from '@shared/components/DeleteButton.js';
import { FitToggleButtonGroup } from '@shared/components/FitButtonGroup.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { HintMark } from '@shared/components/HintMark.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { MenuPortal } from '@shared/components/MenuPortal.js';
import {
  Action,
  ActionDivider,
  ActionItems,
  ResponsiveActions,
} from '@shared/components/ResponsiveActions.js';
import {
  SelectDropdown,
  selectDropdownItems,
} from '@shared/components/SelectDropdown.js';
import { ToolMenu } from '@shared/components/ToolMenu.js';
import { fixedPopperConfig } from '@shared/fixedPopperConfig.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useEscapeKbd } from '@shared/hooks/useEscapeKbd.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import { afterPrefix } from '@shared/types/typeUtils.js';
import type { Feature, LineString } from 'geojson';
import {
  type ChangeEvent,
  Children,
  type CSSProperties,
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type SubmitEvent,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  Button,
  ButtonGroup,
  Dropdown,
  Form,
  InputGroup,
  ToggleButton,
} from 'react-bootstrap';
import { BiShapePolygon } from 'react-icons/bi';
import {
  FaBullseye,
  FaChartArea,
  FaClock,
  FaDiceThree,
  FaMapMarkerAlt,
  FaMousePointer,
  FaPaintBrush,
  FaPalette,
  FaPencilAlt,
  FaPlay,
  FaPlus,
  FaRandom,
  FaRegDotCircle,
  FaRoute,
  FaStop,
  FaSync,
} from 'react-icons/fa';
import { MdTimeline } from 'react-icons/md';
import { PiGraph } from 'react-icons/pi';
import { TbListDetails } from 'react-icons/tb';
import { useDispatch } from 'react-redux';
import { useDebouncedCallback } from 'use-debounce';
import { useAskDeparture } from '../hooks/useAskDeparture.js';
import { useRouteColorizeMode } from '../hooks/useRouteColorizeMode.js';
import {
  routePanelShown,
  routePanelView,
  useOpenRoutePanel,
} from '../hooks/useRoutePanel.js';
import { useRouteToDrawing } from '../hooks/useRouteToDrawing.js';
import {
  type RoutingMode,
  routePlannerColorizeBy,
  routePlannerDelete,
  routePlannerOptimizeOrder,
  routePlannerRecompute,
  routePlannerSetColorizeLegend,
  routePlannerSetFinish,
  routePlannerSetFromCurrentPosition,
  routePlannerSetIsochroneParams,
  routePlannerSetMaxAlternatives,
  routePlannerSetMilestones,
  routePlannerSetMode,
  routePlannerSetPanelOpen,
  routePlannerSetPickMode,
  routePlannerSetRoundtripParams,
  routePlannerSetStart,
  routePlannerSwapEnds,
} from '../model/actions.js';
import { legTransports } from '../model/legTransports.js';
import { pathDetailKeys, routeColorizeFeatures } from '../model/pathDetails.js';
import {
  getFinish,
  getStart,
  isStartOnly,
  routePlannerAlternativesApplicable,
  routePlannerHasTransportOverride,
  routePlannerOptimizeApplicable,
  routePremiumUnlockedSelector,
  storedRouteIsShowingSelector,
} from '../model/reducer.js';
import { MAX_ALTERNATIVES } from '../model/settingsReducer.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { RouteTransportSelect } from './RouteTransportSelect.js';

/** Keeps the colour menu's event keys apart from the ⋮'s own. */
const COLORIZE_PREFIX = 'colorize:';

const modeIcons: Record<RoutingMode, ReactElement> = {
  route: <MdTimeline />,
  trip: <PiGraph />,
  roundtrip: <BiShapePolygon />,
  isochrone: <FaBullseye />,
};

function useParam(
  initValue: number,
  fallbackValue: number,
  commitCallback: (value: number) => void,
) {
  const [value, setValue] = useState(String(initValue));

  const debounceCallback = useDebouncedCallback(
    useCallback(
      (value: string) => {
        commitCallback(Number(value) || fallbackValue);
      },
      [commitCallback, fallbackValue],
    ),
    1000,
  );

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const { value } = e.currentTarget;

      setValue(value);

      debounceCallback(value);
    },
    [debounceCallback],
  );

  const handleSubmit = useCallback(
    (e: SubmitEvent<HTMLFormElement>) => {
      e.preventDefault();

      debounceCallback.flush();
    },
    [debounceCallback],
  );

  return [value, handleChange, handleSubmit, setValue] as const;
}

/**
 * A setting of the ⋮ menu whose values are few and short enough to sit side by
 * side. Full width, against the usual rule for short options: these read as a
 * scale, and an even row of them shows it.
 */
function MenuToggleGroup({
  icon,
  title,
  name,
  value,
  options,
  onChange,
}: {
  icon: ReactElement;
  title: ReactNode;
  name: string;
  value: string;
  options: readonly (readonly [value: string, label: ReactNode])[];
  onChange: (value: string) => void;
}) {
  return (
    <>
      <Dropdown.Divider />

      <Dropdown.Header>
        {icon}
        &nbsp;{title}
      </Dropdown.Header>

      <div className="px-3 pb-2">
        <FitToggleButtonGroup
          className="d-flex"
          type="radio"
          name={name}
          value={value}
          onChange={onChange}
        >
          {options.map(([optionValue, label]) => (
            <ToggleButton
              key={optionValue}
              id={`${name}-${optionValue}`}
              value={optionValue}
              variant="outline-primary"
              size="sm"
            >
              {label}
            </ToggleButton>
          ))}
        </FitToggleButtonGroup>
      </div>
    </>
  );
}

function TripSettings() {
  const dispatch = useDispatch();

  const [seed, handleSeedChange, handleSeedSubmit, setSeed] = useParam(
    useAppSelector((state) => state.routePlanner.roundtripParams.seed),
    0,
    useCallback(
      (seed: number) => {
        dispatch(routePlannerSetRoundtripParams({ seed }));
      },
      [dispatch],
    ),
  );

  const [distance, handleDistanceChange, handleDistanceSubmit] = useParam(
    useAppSelector(
      (state) =>
        Math.round(state.routePlanner.roundtripParams.distance / 100) / 10,
    ),
    5,
    useCallback(
      (value: number) => {
        dispatch(routePlannerSetRoundtripParams({ distance: value * 1000 }));
      },
      [dispatch],
    ),
  );

  const rpm = useRoutePlannerMessages();

  return (
    <>
      <hr />

      <fieldset className="mx-4 mb-4 w-auto">
        <legend>
          <Text m={rpm} k="ghParams.tripParameters" />
        </legend>

        <Form.Group
          controlId="distance"
          as="form"
          onSubmit={handleDistanceSubmit}
        >
          <Form.Label>
            <Text m={rpm} k="ghParams.distance" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              value={distance}
              onChange={handleDistanceChange}
              min={0.1}
              step="any"
              max={1000}
            />

            <InputGroup.Text>km</InputGroup.Text>
          </InputGroup>
        </Form.Group>

        <Form.Group controlId="seed" as="form" onSubmit={handleSeedSubmit}>
          <Form.Label className="mt-2">
            <Text m={rpm} k="ghParams.seed" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              value={seed}
              onChange={handleSeedChange}
            />

            <Button
              onClick={() => {
                const seed = Math.floor(Math.random() * 100000);

                setSeed(String(seed));

                return dispatch(
                  routePlannerSetRoundtripParams({
                    seed,
                  }),
                );
              }}
            >
              <FaDiceThree />
            </Button>
          </InputGroup>
        </Form.Group>
      </fieldset>
    </>
  );
}

function IsochroneSettings() {
  const dispatch = useDispatch();

  const [buckets, handleBucketsChange, handleBucketsSubmit] = useParam(
    useAppSelector((state) => state.routePlanner.isochroneParams.buckets),
    0,
    useCallback(
      (buckets: number) => {
        dispatch(routePlannerSetIsochroneParams({ buckets }));
      },
      [dispatch],
    ),
  );

  const [distanceLimit, handleDistanceLimitChange, handleDistanceLimitSubmit] =
    useParam(
      useAppSelector(
        (state) =>
          Math.round(state.routePlanner.isochroneParams.distanceLimit / 100) /
          10,
      ),
      0,
      useCallback(
        (value: number) => {
          dispatch(
            routePlannerSetIsochroneParams({ distanceLimit: value * 1000 }),
          );
        },
        [dispatch],
      ),
    );

  const [timeLimit, handleTimeLimitChange, handleTimeLimitSubmit] = useParam(
    useAppSelector((state) =>
      Math.round(state.routePlanner.isochroneParams.timeLimit / 60),
    ),
    10,
    useCallback(
      (value: number) => {
        dispatch(routePlannerSetIsochroneParams({ timeLimit: value * 60 }));
      },
      [dispatch],
    ),
  );

  const reverseFlow = useAppSelector(
    (state) => state.routePlanner.isochroneParams.reverseFlow,
  );

  const handleReverseFlowChange = (e: ChangeEvent<HTMLInputElement>) => {
    dispatch(
      routePlannerSetIsochroneParams({
        reverseFlow: e.currentTarget.checked,
      }),
    );
  };

  const rpm = useRoutePlannerMessages();

  const ghParams = rpm?.ghParams;

  return (
    <>
      <hr />

      <fieldset className="mx-4 mb-4 w-auto">
        <legend>
          <Text m={rpm} k="ghParams.isochroneParameters" />
        </legend>

        <Form.Group
          controlId="timeLimit"
          as="form"
          onSubmit={handleTimeLimitSubmit}
        >
          <Form.Label>
            <Text m={rpm} k="ghParams.timeLimit" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              value={timeLimit}
              onChange={handleTimeLimitChange}
              min={0.1}
              step="any"
              max={12 * 60}
              disabled={distanceLimit !== '0'}
            />

            <InputGroup.Text>
              <Text k="general.minutes" />
            </InputGroup.Text>
          </InputGroup>
        </Form.Group>

        <Form.Group
          controlId="distanceLimit"
          as="form"
          onSubmit={handleDistanceLimitSubmit}
        >
          <Form.Label className="mt-2">
            <Text m={rpm} k="ghParams.distanceLimit" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              value={distanceLimit === '0' ? '' : distanceLimit}
              onChange={handleDistanceLimitChange}
              min={0}
              step="any"
              max={1000}
            />

            <InputGroup.Text>km</InputGroup.Text>
          </InputGroup>
        </Form.Group>

        <Form.Group
          controlId="buckets"
          as="form"
          onSubmit={handleBucketsSubmit}
        >
          <Form.Label className="mt-2">
            <Text m={rpm} k="ghParams.buckets" />
          </Form.Label>

          <Form.Control
            type="number"
            value={buckets}
            onChange={handleBucketsChange}
            min={1}
            step={1}
            max={5}
          />
        </Form.Group>

        <Form.Group className="mt-2 d-flex">
          <Form.Check
            id="isoReverseFlow"
            type="checkbox"
            checked={reverseFlow}
            label={ghParams?.reverseFlow}
            onChange={handleReverseFlowChange}
          />

          <HintMark hint={ghParams?.reverseFlowHint} />
        </Form.Group>
      </fieldset>
    </>
  );
}

type Props = { children: ReactNode; style: CSSProperties; className: string };

const GraphopperModeMenu = forwardRef<HTMLDivElement, Props>(
  ({ children, style, className }, ref) => {
    return (
      <div ref={ref} style={style} className={className}>
        {children}

        {Children.toArray(children)
          .filter(
            (
              item,
            ): item is ReactElement & { props: { eventKey: string | null } } =>
              typeof item === 'object' &&
              item !== null &&
              'props' in item &&
              typeof item.props === 'object' &&
              item.props !== null &&
              'active' in item.props &&
              typeof item.props.active === 'boolean' &&
              item.props.active,
          )
          .map((item) => {
            return (
              <Fragment key={`m-${item.props.eventKey}`}>
                {item.props.eventKey === 'roundtrip' ? (
                  <TripSettings />
                ) : item.props.eventKey === 'isochrone' ? (
                  <IsochroneSettings />
                ) : null}
              </Fragment>
            );
          })}
      </div>
    );
  },
);

GraphopperModeMenu.displayName = 'GraphopperModeMenu';

export default function RoutePlannerMenu(): ReactElement {
  const m = useMessages();

  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const manualAction = useManualAction();

  const milestones = useAppSelector((state) => state.routePlanner.milestones);

  const { places: savedPlaces, choosePlace, addPlace } = useSavedPlaces();

  const savedPlaceItems =
    savedPlaces.length === 0 ? (
      <Dropdown.Item as="button" eventKey="add-place">
        <FaPlus />
        <MenuLabel>
          <Text k="main.addPlace" />
        </MenuLabel>
      </Dropdown.Item>
    ) : (
      savedPlaces.map((place) => (
        <Dropdown.Item as="button" key={place.key} eventKey={place.key}>
          {place.icon}
          <MenuLabel>{place.label}</MenuLabel>
        </Dropdown.Item>
      ))
    );

  const activeTransportType = useAppSelector(
    (state) => state.routePlanner.transportType,
  );

  const activeMode = useAppSelector((state) => state.routePlanner.mode);

  const pickPointMode = useAppSelector((state) => state.routePlanner.pickMode);

  const routeFound = useAppSelector(
    (state) => state.routePlanner.alternatives.length > 0,
  );

  // The route on screen is the one the open map has stored, rather than one the
  // router was just asked for.
  const storedRouteShowing = useAppSelector(storedRouteIsShowingSelector);

  const maxAlternatives = useAppSelector(
    (state) => state.routePlannerSettings.maxAlternatives,
  );

  const alternativesApplicable = useAppSelector((state) =>
    routePlannerAlternativesApplicable(state.routePlanner),
  );

  // Isochrones replace the route alternatives, so the result-dependent controls
  // key off either. Most of them (colorize, elevation profile, milestones,
  // optimization) only make sense for a route and stay route-only.
  const isochronesFound = useAppSelector(
    (state) => (state.routePlanner.isochrones?.length ?? 0) > 0,
  );

  const convertRouteToDrawing = useRouteToDrawing();

  const resultFound = routeFound || isochronesFound;

  // A single placed point is already worth a delete — it is what the next click
  // would extend, and no route needs to have been computed yet.
  const hasRoute = useAppSelector(
    (state) => state.routePlanner.points.length > 0,
  );

  const colorizeBy = useRouteColorizeMode();

  const departure = useAppSelector((state) => state.routePlanner.departure);

  const askDeparture = useAskDeparture();

  const lacksDeparture = (mode: ColorizingMode) =>
    departure === null && colorizerNeedsSun(mode);

  const premiumUnlocked = useAppSelector(routePremiumUnlockedSelector);

  const premiumColorize = usePremiumColorizeLock(premiumUnlocked);

  const points = useAppSelector((state) => state.routePlanner.points);

  const colorizeLegend = useAppSelector(
    (state) => state.routePlannerSettings.colorizeLegend,
  );

  const alternatives = useAppSelector(
    (state) => state.routePlanner.alternatives,
  );

  const activeAlternativeIndex = useAppSelector(
    (state) => state.routePlanner.activeAlternativeIndex,
  );

  const cm = useColorizerMessages();

  // The active alternative as a single line, used only to gate which colorize
  // modes apply (e.g. speed needs timestamps a planned route lacks).
  const lineFeatures = useMemo<Feature<LineString>[]>(
    () => routeColorizeFeatures(alternatives[activeAlternativeIndex]),
    [alternatives, activeAlternativeIndex],
  );

  const isModeAvailable = (mode: (typeof colorizingModes)[number]) => {
    // The active mode keeps its slot whatever the route holds: it still paints
    // the line, and dropping it from the list would leave the toggle unable to
    // name what is on — with no way to switch it off but picking something else.
    // The sun is computed once its mode is picked, for any route.
    if (mode === colorizeBy || colorizerNeedsSun(mode)) {
      return true;
    }

    const { isAvailable } = colorizers[mode];

    return !isAvailable || isAvailable(lineFeatures);
  };

  const elevationProfileIsVisible = useAppSelector(
    (state) => state.elevationChart.target?.type === 'route-planner',
  );

  const routePanelOpen = useAppSelector(routePanelShown);

  const routePanelShowsWeather = useAppSelector(
    (state) => routePanelView(state) === 'weather',
  );

  const openRoutePanel = useOpenRoutePanel();

  const canSwap = useAppSelector(
    (state) => state.routePlanner.points.length > 1,
  );

  // Truthy (a purchase callback) only for non-premium users; optimization is a
  // premium feature, so its menu items stay disabled for them while the gem
  // remains clickable to start the purchase flow.
  const becomePremium = useBecomePremium();

  // Optimization eligibility, shared with the processor (see reducer.ts).
  const optimizeApplicable = useAppSelector((state) =>
    routePlannerOptimizeApplicable(state.routePlanner),
  );

  // Multimodal routes can't be reordered under a single profile.
  const optimizeBlocked = useAppSelector((state) =>
    routePlannerHasTransportOverride(state.routePlanner),
  );

  const startPoint = useAppSelector(
    (state) => getStart(state.routePlanner) ?? null,
  );

  const finishPoint = useAppSelector(
    (state) => getFinish(state.routePlanner) ?? null,
  );

  // Only the optimize items still come in as event keys; every other action
  // dispatches from where it is declared.
  const handleMoreSelect = (eventKey: string | null) => {
    const colorize = eventKey
      ? afterPrefix(eventKey, COLORIZE_PREFIX)
      : undefined;

    if (colorize) {
      selectColorize(colorize);

      return;
    }

    switch (eventKey) {
      case 'optimize-fixed-start':
        dispatch(routePlannerOptimizeOrder('fixed-start'));

        break;

      case 'optimize-fixed-start-end':
        dispatch(routePlannerOptimizeOrder('fixed-start-end'));

        break;

      case 'optimize-roundtrip':
        dispatch(routePlannerOptimizeOrder('roundtrip'));

        break;

      case 'optimize-free':
        dispatch(routePlannerOptimizeOrder('free'));

        break;
    }
  };

  const activeTTDef = transportTypeDefs[activeTransportType];

  // As the map click in `RoutePlannerResult` sets it.
  const startArmed =
    pickPointMode === 'start' ||
    (pickPointMode !== null &&
      isStartOnly({ transportType: activeTransportType, mode: activeMode }));

  const inactiveKbd = useEscapeKbd(routePlannerSetPickMode(null));

  const inactiveItem = (
    <Dropdown.Item
      as="button"
      eventKey="inactive"
      active={pickPointMode === null}
    >
      <FaMousePointer />
      <MenuLabel>
        <Text m={rpm} k="point.inactive" />
      </MenuLabel>
      {inactiveKbd && (
        <MenuGutter>
          <kbd>{inactiveKbd}</kbd>
        </MenuGutter>
      )}
    </Dropdown.Item>
  );

  // Only GraphHopper reports path details, and only the ones the legs' profiles
  // ask for; a mode reading anything else can never be filled in here.
  const offeredDetails = useMemo(() => {
    const legs = legTransports(points, activeTransportType);

    const transports =
      activeMode === 'route' && premiumUnlocked && legs.length > 0
        ? new Set(legs)
        : [activeTransportType];

    return new Set(
      [...transports].flatMap((transport) =>
        transportTypeDefs[transport].api === 'gh'
          ? pathDetailKeys(transport)
          : [],
      ),
    );
  }, [points, activeTransportType, activeMode, premiumUnlocked]);

  // Hide what this profile can never carry — the recorded sensor and device
  // channels, and any path detail it does not ask the router for. Disable what
  // it merely lacks: that comes and goes with the roads routed over.
  const colorizeOptions = [
    ...legendToggleOption(colorizeBy, colorizeLegend, cm?.legend),
    ...colorizeModeOptions({
      modes: colorizingModes.filter(
        (mode) =>
          colorizerDetails(mode).some((detail) => offeredDetails.has(detail)) ||
          isModeAvailable(mode),
      ),
      labels: cm?.mode,
      activeMode: colorizeBy,
      premiumColorize,
      isAvailable: isModeAvailable,
      asksFirst: lacksDeparture,
    }),
  ];

  async function selectColorize(mode: string) {
    if (mode === LEGEND_ITEM) {
      dispatch(routePlannerSetColorizeLegend());

      return;
    }

    trackMatomo(['trackEvent', 'RoutePlanner', 'colorize', mode]);

    const colorizeBy = ColorizingModeSchema.nullable().parse(
      mode === 'none' ? null : mode,
    );

    if (colorizeBy && lacksDeparture(colorizeBy) && !(await askDeparture())) {
      return;
    }

    dispatch(routePlannerColorizeBy(colorizeBy));
  }

  const [routePlannerDropdownOpen, setRoutePlannerDropdownOpen] =
    useState(false);

  return (
    <ToolMenu tool="route-planner" mapClicksIdle={pickPointMode === null}>
      <RouteTransportSelect />

      {activeTTDef?.api === 'gh' && (
        <Dropdown
          onSelect={(mode) => {
            dispatch(routePlannerSetMode(mode as RoutingMode));
          }}
          show={routePlannerDropdownOpen}
          onToggle={(nextShow, { source }) => {
            if (source !== 'select') {
              setRoutePlannerDropdownOpen(nextShow);
            }
          }}
        >
          <LongPressTooltip
            label={
              rpm?.mode[
                activeMode === 'roundtrip' ? 'routndtrip-gh' : activeMode
              ]
            }
            name={rpm?.modeLabel}
            priority={4}
          >
            {({ props, label, labelClassName }) => (
              <Dropdown.Toggle id="mode" variant="secondary" {...props}>
                {modeIcons[activeMode]}{' '}
                <span className={labelClassName}>{label}</span>
              </Dropdown.Toggle>
            )}
          </LongPressTooltip>

          <MenuPortal>
            <Dropdown.Menu
              className="fm-dropdown-fixed"
              popperConfig={fixedPopperConfig}
              as={GraphopperModeMenu}
            >
              {(
                ['route', 'roundtrip', 'isochrone'] satisfies RoutingMode[]
              ).map((mode) => (
                <Dropdown.Item
                  as="button"
                  eventKey={mode}
                  key={mode}
                  title={rpm?.mode[mode]}
                  active={activeMode === mode}
                >
                  {modeIcons[mode]}
                  <MenuLabel>
                    {rpm?.mode[mode === 'roundtrip' ? 'routndtrip-gh' : mode] ??
                      '…'}
                  </MenuLabel>
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </MenuPortal>
        </Dropdown>
      )}

      {activeTTDef?.api === 'osrm' && (
        <SelectDropdown
          id="mode"
          priority={4}
          name={rpm?.modeLabel}
          value={activeMode}
          onSelect={(mode) => {
            dispatch(routePlannerSetMode(mode as RoutingMode));
          }}
          options={(['route', 'trip', 'roundtrip'] satisfies RoutingMode[]).map(
            (mode) => ({
              value: mode,
              label: <Text m={rpm} k={`mode.${mode}`} />,
              icon: modeIcons[mode],
              title: rpm?.mode[mode],
            }),
          )}
        />
      )}

      <ButtonGroup>
        <Dropdown
          className="btn-group"
          id="set-start-dropdown"
          onSelect={(eventKey) => {
            if (eventKey === 'pick') {
              dispatch(routePlannerSetPickMode('start'));
            } else if (eventKey === 'inactive') {
              dispatch(routePlannerSetPickMode(null));
            } else if (eventKey === 'current') {
              dispatch(routePlannerSetFromCurrentPosition('start'));
            } else if (eventKey === 'add-place') {
              addPlace();
            } else if (eventKey === 'departure') {
              dispatch(selectFeature({ type: 'route-point', id: 0 }));
            } else if (eventKey === 'from-finish' && finishPoint) {
              dispatch(
                routePlannerSetStart({
                  lat: finishPoint.lat,
                  lon: finishPoint.lon,
                }),
              );
            } else {
              const at = choosePlace(eventKey, 'routeStart');

              if (at) {
                dispatch(routePlannerSetStart(at));
              }
            }
          }}
        >
          <LongPressTooltip priority={3} label={rpm?.start}>
            {({ label, labelClassName, props }) => (
              <Dropdown.Toggle
                variant="secondary"
                active={startArmed}
                {...props}
              >
                <FaPlay color="#409a40" />

                <span className={labelClassName}> {label}</span>
              </Dropdown.Toggle>
            )}
          </LongPressTooltip>

          <FmDropdownMenu>
            {inactiveItem}

            <Dropdown.Item as="button" eventKey="pick" active={startArmed}>
              <FaMapMarkerAlt />
              <MenuLabel>
                <Text m={rpm} k="point.pick" />
              </MenuLabel>
            </Dropdown.Item>

            <Dropdown.Item as="button" eventKey="current">
              <FaRegDotCircle />
              <MenuLabel>
                <Text m={rpm} k="point.current" />
              </MenuLabel>
            </Dropdown.Item>

            {savedPlaceItems}

            {finishPoint &&
              activeMode !== 'roundtrip' &&
              activeMode !== 'isochrone' && (
                <Dropdown.Item as="button" eventKey="from-finish">
                  <FaStop color="#d9534f" />
                  <MenuLabel>
                    <Text m={rpm} k="point.fromFinish" />
                  </MenuLabel>
                </Dropdown.Item>
              )}

            {startPoint && activeMode !== 'isochrone' && (
              <>
                <Dropdown.Divider />

                <Dropdown.Item as="button" eventKey="departure">
                  <FaClock />
                  <MenuLabel>
                    <Text m={rpm} k="departureTime" />
                  </MenuLabel>
                </Dropdown.Item>
              </>
            )}
          </FmDropdownMenu>
        </Dropdown>

        {activeMode !== 'roundtrip' && activeMode !== 'isochrone' && (
          <>
            <LongPressTooltip label={rpm?.swap}>
              {({ label, labelClassName, props }) => (
                <Button
                  variant="secondary"
                  onClick={() => dispatch(routePlannerSwapEnds())}
                  disabled={!canSwap}
                  {...props}
                >
                  ⇆<span className={labelClassName}> {label}</span>
                </Button>
              )}
            </LongPressTooltip>

            <Dropdown
              id="set-finish-dropdown"
              className="btn-group"
              onSelect={(eventKey) => {
                if (eventKey === 'pick') {
                  dispatch(routePlannerSetPickMode('finish'));
                } else if (eventKey === 'inactive') {
                  dispatch(routePlannerSetPickMode(null));
                } else if (eventKey === 'current') {
                  dispatch(routePlannerSetFromCurrentPosition('finish'));
                } else if (eventKey === 'add-place') {
                  addPlace();
                } else if (eventKey === 'from-start' && startPoint) {
                  dispatch(
                    routePlannerSetFinish({
                      lat: startPoint.lat,
                      lon: startPoint.lon,
                    }),
                  );
                } else {
                  const at = choosePlace(eventKey, 'routeFinish');

                  if (at) {
                    dispatch(routePlannerSetFinish(at));
                  }
                }
              }}
            >
              <LongPressTooltip priority={3} label={rpm?.finish}>
                {({ label, labelClassName, props }) => (
                  <Dropdown.Toggle
                    variant="secondary"
                    active={pickPointMode === 'finish'}
                    {...props}
                  >
                    <FaStop color="#d9534f" />

                    <span className={labelClassName}> {label}</span>
                  </Dropdown.Toggle>
                )}
              </LongPressTooltip>

              <FmDropdownMenu>
                {inactiveItem}

                <Dropdown.Item
                  as="button"
                  eventKey="pick"
                  active={pickPointMode === 'finish'}
                >
                  <FaMapMarkerAlt />
                  <MenuLabel>
                    <Text m={rpm} k="point.pick" />
                  </MenuLabel>
                </Dropdown.Item>

                <Dropdown.Item as="button" eventKey="current">
                  <FaRegDotCircle />
                  <MenuLabel>
                    <Text m={rpm} k="point.current" />
                  </MenuLabel>
                </Dropdown.Item>

                {savedPlaceItems}

                {startPoint && (
                  <Dropdown.Item as="button" eventKey="from-start">
                    <FaPlay color="#409a40" />
                    <MenuLabel>
                      <Text m={rpm} k="point.fromStart" />
                    </MenuLabel>
                  </Dropdown.Item>
                )}
              </FmDropdownMenu>
            </Dropdown>
          </>
        )}
      </ButtonGroup>

      <ResponsiveActions
        // The gap the buttons beside it are set in.
        gap={1}
        onSelect={handleMoreSelect}
      >
        {routeFound && (
          // Packed, a submenu of the ⋮; it folds after the elevation profile.
          <Action
            label={
              colorizeOptions.find(
                (option) => option.value === (colorizeBy ?? 'none'),
              )?.label ?? cm?.colorizeBy
            }
            menuLabel={cm?.colorizeBy}
            icon={<FaPalette />}
            foldPriority={4}
            labelPriority={3}
            menuOnly
            menu={selectDropdownItems(
              colorizeOptions,
              colorizeBy ?? 'none',
              COLORIZE_PREFIX,
            )}
          />
        )}

        {routeFound && (
          <Action
            label={m?.general.elevationProfile}
            icon={<FaChartArea />}
            foldPriority={3}
            labelPriority={2}
            active={elevationProfileIsVisible}
            onClick={() => {
              dispatch(
                elevationProfileIsVisible
                  ? elevationChartClose()
                  : elevationChartOpen({ type: 'route-planner' }),
              );
            }}
          />
        )}

        {routeFound && (
          // One panel for both views; never in the ⋮, the way back to a
          // closed panel.
          <Action
            label={rpm?.itinerary.button}
            icon={<TbListDetails />}
            labelPriority={2}
            requiresOnline={routePanelShowsWeather}
            active={routePanelOpen}
            onClick={() => {
              if (routePanelOpen) {
                dispatch(routePlannerSetPanelOpen(false));
              } else {
                openRoutePanel();
              }
            }}
          />
        )}

        {resultFound && (
          <Action
            label={m?.general.convertToDrawing}
            icon={<FaPencilAlt />}
            showFrom="never"
            onClick={() => {
              void convertRouteToDrawing();
            }}
          />
        )}

        {resultFound && (
          <Action
            label={rpm?.style.menuItem}
            icon={<FaPaintBrush />}
            showFrom="never"
            onClick={() => {
              dispatch(setActiveModal({ type: 'route-planner-style' }));
            }}
          />
        )}

        {/* Only a route that came with the map is not already fresh. */}
        {resultFound && storedRouteShowing && (
          <Action
            label={rpm?.recompute}
            icon={<FaSync />}
            showFrom="never"
            onClick={() => {
              dispatch(routePlannerRecompute());
            }}
          />
        )}

        {resultFound && (
          <ActionItems>
            {routeFound && (
              <MenuToggleGroup
                icon={<FaMapMarkerAlt />}
                title={<Text m={rpm} k="milestones" />}
                name="milestones"
                // A group's value is a string, so the off state is spelled
                // rather than being the `false` the setting holds.
                value={milestones || 'off'}
                options={[
                  ['off', <Text key="off" m={rpm} k="milestonesOff" />],
                  ['abs', 'km'],
                  ['rel', '%'],
                ]}
                onChange={(value) => {
                  dispatch(
                    routePlannerSetMilestones(
                      value === 'off' ? false : (value as 'abs' | 'rel'),
                    ),
                  );
                }}
              />
            )}

            {/* Not for the map's own stored route: the count is not part of
                  `routeKey`, so nothing would re-route. */}
            {alternativesApplicable && !storedRouteShowing && (
              <MenuToggleGroup
                icon={<FaRoute />}
                title={<Text m={rpm} k="maxAlternatives" />}
                name="maxAlternatives"
                value={String(maxAlternatives)}
                options={Array.from(
                  { length: MAX_ALTERNATIVES },
                  (_, i) => [String(i + 1), String(i + 1)] as const,
                )}
                onChange={(value) => {
                  dispatch(routePlannerSetMaxAlternatives(Number(value)));
                }}
              />
            )}

            {optimizeApplicable && (
              <>
                <Dropdown.Divider />

                {/* A row, so the label truncates and not the gem. */}
                <Dropdown.Header className="d-flex align-items-center gap-1">
                  <FaRandom className="flex-shrink-0" />
                  <MenuLabel>
                    <Text m={rpm} k="optimize.label" />
                  </MenuLabel>
                  <PremiumGem nested />
                </Dropdown.Header>

                {(
                  [
                    ['optimize-fixed-start', 'fixedStart'],
                    ['optimize-fixed-start-end', 'fixedStartEnd'],
                    ['optimize-roundtrip', 'roundtrip'],
                    ['optimize-free', 'free'],
                  ] as const
                ).map(([eventKey, key]) => (
                  <Dropdown.Item
                    as="button"
                    key={eventKey}
                    eventKey={eventKey}
                    disabled={optimizeBlocked || Boolean(becomePremium)}
                  >
                    <MenuLabel>
                      <Text m={rpm} k={`optimize.${key}`} />
                    </MenuLabel>
                  </Dropdown.Item>
                ))}
              </>
            )}
          </ActionItems>
        )}

        <ActionDivider />

        <Action {...manualAction('route-planner')} />
      </ResponsiveActions>

      {hasRoute && <DeleteButton action={routePlannerDelete()} />}
    </ToolMenu>
  );
}
