import { selectFeature } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { encodePanel } from '@app/url/panelParam.js';
import { noteMapMoved } from '@app/url/urlUpdating.js';
import { useOpenManual } from '@features/documents/hooks/useOpenManual.js';
import { EventSearchItem } from '@features/events/components/EventSearchItem.js';
import { EVENTS_LAYER } from '@features/events/model/actions.js';
import {
  eventsLayerOnSelector,
  selectedEventId,
} from '@features/events/model/selectors.js';
import { useEventMatches } from '@features/events/useEventMatches.js';
import {
  type SavedPlace,
  useSavedPlaces,
} from '@features/homeLocation/useSavedPlaces.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { mapRefocus, mapToggleLayer } from '@features/map/model/actions.js';
import { panToUncovered } from '@features/map/panToUncovered.js';
import { SourceName } from '@features/objects/components/SourceName.js';
import { objectsSetFilter } from '@features/objects/model/actions.js';
import type { ObjectCategory } from '@features/objects/objectCategories.js';
import { sameFilter } from '@features/objects/useMatchedCategories.js';
import { useObjectCategories } from '@features/objects/useObjectCategories.js';
import { usePoiMatches } from '@features/objects/usePoiMatches.js';
import { isLocalSearchQuery } from '@features/search/localQuery.js';
import { pickShowsDetailsSelector } from '@features/search/model/selectors.js';
import { elementTypeIcon } from '@osm/elementTypeIcons.js';
import {
  getOsmAddress,
  getOsmName,
  joinGenericNameParts,
  resolveGenericName,
} from '@osm/osmNameResolver.js';
import { osmTagToIconMapping } from '@osm/osmTagToIconMapping.js';
import { useGenericNameParts } from '@osm/useGenericNameResolver.js';
import { Checkbox } from '@shared/components/Checkbox.js';
import { ExperimentalFunction } from '@shared/components/ExperimentalFunction.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { IconGlyph } from '@shared/components/IconGlyph.js';
import {
  LongPressTooltip,
  type TooltipTargetProps,
} from '@shared/components/LongPressTooltip.js';
import { MapLayerItem } from '@shared/components/MapLayerItem.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { OfflineBadge } from '@shared/components/OfflineBadge.js';
import { OnlineOnlyItem } from '@shared/components/OnlineOnlyItem.js';
import { useModalLink } from '@shared/components/ShowModalLink.js';
import { isClosedGeometry } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useEffectiveChosenLanguage } from '@shared/hooks/useEffectiveChosenLanguage.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import {
  featureIdsEqual,
  type OsmFeatureId,
  stringifyFeatureId,
} from '@shared/types/featureId.js';
import { point } from '@turf/helpers';
import clsx from 'clsx';
import type { Geometry } from 'geojson';
import {
  type ChangeEvent,
  type ClipboardEvent,
  Fragment,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Button,
  ButtonGroup,
  Dropdown,
  type DropdownProps,
  Form,
  InputGroup,
} from 'react-bootstrap';
import {
  FaBook,
  FaCaretDown,
  FaCaretUp,
  FaDrawPolygon,
  FaPaintBrush,
  FaSearch,
  FaTimes,
} from 'react-icons/fa';
import { GoDotFill } from 'react-icons/go';
import { MdPolyline } from 'react-icons/md';
import { useDispatch, useStore } from 'react-redux';
import { freemapLinkTarget } from '../freemapLink.js';
import {
  type CommandMatch,
  useCommandMatches,
} from '../hooks/useCommandMatches.js';
import { type PlaceMatch, usePlaceMatches } from '../hooks/usePlaceMatches.js';
import {
  SEARCH_PROGRESS_ID,
  type SearchResult,
  type SearchSource,
  searchLimitStep,
  searchRecentAdd,
  searchRecentRemove,
  searchSelectResult,
  searchSetHover,
  searchSetQuery,
  searchSetResults,
  searchUnsetHover,
} from '../model/actions.js';
import { isLookupResult, resultExtentM } from '../model/resultUtils.js';
import classes from './SearchMenu.module.css';
import { HideArrow, minQueryLength, suggestDelayMs } from './searchInput.js';

type Props = {
  hidden?: boolean;
  preventShortcut?: boolean;
};

// One empty list, so the effects that depend on it don't run every render.
const NO_PLACES: PlaceMatch[] = [];

const NO_POSITIONS: number[] = [];

/**
 * A saved place as a search result, to preview and to pick. Its id is the
 * place's, so a pick of one already on the map selects that one.
 */
function placeResult(place: SavedPlace): SearchResult {
  return {
    source: 'place',
    id: { type: 'other', id: place.key },
    geojson: point([place.position.lon, place.position.lat]),
    displayName: place.label,
  };
}

function PlaceItem({
  place,
  positions,
}: {
  place: SavedPlace;
  positions: number[];
}) {
  const dispatch = useDispatch();

  const result = placeResult(place);

  return (
    <Dropdown.Item
      as="button"
      type="button"
      eventKey={`saved-${place.key}`}
      onClick={preventDefault}
      // Previewed as the other results are.
      onMouseEnter={() => dispatch(searchSetHover(result))}
      onMouseLeave={() => dispatch(searchUnsetHover(result.id))}
      onFocus={() => dispatch(searchSetHover(result))}
      onBlur={() => dispatch(searchUnsetHover(result.id))}
    >
      {place.icon}

      <MenuLabel>
        <Highlight text={place.label} at={positions} />
      </MenuLabel>
    </Dropdown.Item>
  );
}

function preventDefault(e: { preventDefault: () => void }) {
  e.preventDefault();
}

/**
 * Focus that is not the box's to take: somewhere text goes, or a modal's own —
 * which is bounced straight back (`enforceFocus`), leaving the list showing
 * behind the backdrop and swallowing the next map click.
 */
function holdsFocus(el: Element | null): boolean {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLElement && el.isContentEditable) ||
    Boolean(el?.closest('[role="dialog"], .modal'))
  );
}

/** An OSM element's type; a way that came closed as such. */
function typeSymbol(
  elementType: OsmFeatureId['elementType'],
  geometry: Geometry | null | undefined,
): ReactNode {
  const Icon = elementTypeIcon(
    elementType,
    Boolean(geometry && isClosedGeometry(geometry)),
  );

  return <Icon />;
}

// Not the OSM element icons: a WMS feature is no OSM element.
const wmsShapeSymbol: Record<string, ReactNode> = {
  Point: <GoDotFill />,
  MultiPoint: <GoDotFill />,
  LineString: <MdPolyline />,
  MultiLineString: <MdPolyline />,
  Polyline: <MdPolyline />,
  Polygon: <FaDrawPolygon />,
  MultiPolygon: <FaDrawPolygon />,
};

export function SearchMenu({ hidden, preventShortcut }: Props): ReactElement {
  const m = useMessages();

  const modalLink = useModalLink();

  const styleLink = modalLink({ type: 'search-result-style' });

  const openManual = useOpenManual('toolbar');

  const online = useOnline();

  const dispatch = useDispatch();

  const store = useStore<RootState>();

  const results = useAppSelector((state) => state.search.results);

  const selection = useAppSelector((state) => state.main.selection);

  const query = useAppSelector((state) => state.search.query);

  const recent = useAppSelector((state) => state.searchSettings.recent);

  const more = useAppSelector((state) => state.search.more);

  // A request already running would answer the same Show more twice, so it is
  // neither offered nor reachable until it lands.
  const searching = useAppSelector((state) =>
    state.progress.includes(SEARCH_PROGRESS_ID),
  );

  const [value, setValue] = useState(query);

  const [open, setOpen] = useState(false);

  // `more` describes the results in the store, so the box must be holding the
  // query they answer: Enter on a half-typed one would otherwise ask for a
  // longer page of something else, and land a list longer than it believes.
  const canShowMore = more && !searching && value === query;

  /**
   * What the box last asked for, which the store's `query` cannot answer:
   * emptying the box throws its results away but leaves `query` naming them,
   * so the same query pasted back in one step would be skipped as already
   * searched and the box would stay empty until Enter.
   */
  const askedRef = useRef(query);

  // How many the list is currently asking for. Show more raises it; anything
  // that changes the query puts it back to one page.
  const [limit, setLimit] = useState(searchLimitStep);

  useEffect(() => {
    // Only a query from somewhere else — a URL restore, say — belongs in the
    // box. Writing our own suggestion back into it reverts a keystroke that
    // lands between the dispatch and this effect.
    if (query !== askedRef.current) {
      setValue(query);
    }

    setLimit(searchLimitStep);

    // However the query changed — submitted here, restored from the URL, set
    // by picking a result — it has been asked and must not be suggested again.
    askedRef.current = query;
  }, [query]);

  // The app's own functions and maps, answered from here while the geocoder is
  // still being asked. A query that answers itself is about a place, not a
  // function, so it is left alone.
  const commands = useCommandMatches(isLocalSearchQuery(value) ? '' : value);

  const { places: savedPlaces, choosePlace } = useSavedPlaces();

  const placeMatches = usePlaceMatches(value, savedPlaces);

  // The user's places: all of them under an empty box, beside the recent
  // searches, and by name once something is typed.
  const shownPlaces =
    isLocalSearchQuery(value) || (!value && results.length > 0)
      ? NO_PLACES
      : placeMatches;

  const functionMatches = commands.filter(
    ({ command }) => command.kind === 'function',
  );

  const mapMatches = commands.filter(({ command }) => command.kind === 'map');

  const manualMatches = commands.filter(
    ({ command }) => command.kind === 'manual',
  );

  const objectsActive = useAppSelector((state) => state.objects.active);

  // The categories listed under an empty box, so they can be switched off from
  // here. One unticked there stays listed while the list is up.
  // TODO: rows cleared elsewhere (Clear map) stay listed until the list closes;
  // offline, ticking one back on starts a fetch that fails.
  const [poiShelf, setPoiShelf] = useState<string[]>([]);

  const shelfKeys = useMemo(
    () =>
      window.fmEmbedded
        ? []
        : [
            ...poiShelf,
            ...objectsActive.filter(
              (key) => !poiShelf.some((s) => sameFilter(s, key)),
            ),
          ],
    [poiShelf, objectsActive],
  );

  const allCategories = useObjectCategories(!value && shelfKeys.length > 0);

  // Held back until the names land, so the rows don't show raw tags first. A
  // filter no category names (one from an old link) shows as its tags.
  const shelfCategories = useMemo(
    () =>
      value || allCategories.length === 0
        ? []
        : shelfKeys.map(
            (key): ObjectCategory =>
              allCategories.find((c) => sameFilter(c.key, key)) ?? {
                key,
                name: key,
                tags: key.split(',').map((tag) => {
                  const at = tag.indexOf('=');

                  return at < 0
                    ? { key: tag }
                    : { key: tag.slice(0, at), value: tag.slice(at + 1) };
                }),
              },
          ),
    [value, shelfKeys, allCategories],
  );

  // The POI categories the query names, which switch what the map shows rather
  // than going somewhere. Offline they are left out: the objects are fetched.
  const poiMatches = usePoiMatches(
    !online || isLocalSearchQuery(value) ? '' : value,
  );

  // The query a place was picked for: events still on their way for it would
  // reopen the list over the place.
  const [pickedFor, setPickedFor] = useState<string | null>(null);

  // Upcoming events by title, which need the API.
  const eventMatches = useEventMatches(
    hidden ||
      !online ||
      window.fmEmbedded ||
      isLocalSearchQuery(value) ||
      value === pickedFor
      ? ''
      : value,
  );

  const selectedEvent = useAppSelector(selectedEventId);

  const activeIndexOf = (key: string) =>
    objectsActive.findIndex((item) => sameFilter(item, key));

  // Offline the box still finds what the query itself carries; anything else
  // has to be asked of the geocoder, and only that goes dead.
  const needsGeocoder = !online && Boolean(value) && !isLocalSearchQuery(value);

  const hasRecent = recent.length > 0 && !window.fmEmbedded;

  const hasPlaces = savedPlaces.length > 0 && !window.fmEmbedded;

  const recentShown = !value && results.length === 0 && hasRecent;

  // What an empty box lists.
  const emptyListShown =
    recentShown ||
    (!value && (shownPlaces.length > 0 || shelfCategories.length > 0));

  const hasRows =
    results.length > 0 ||
    shownPlaces.length > 0 ||
    shelfCategories.length > 0 ||
    commands.length > 0 ||
    poiMatches.length > 0 ||
    eventMatches.length > 0 ||
    recentShown;

  // Suggest while typing, skipping what has already been asked for.
  useEffect(() => {
    if (
      needsGeocoder ||
      value.length < minQueryLength ||
      value === askedRef.current
    ) {
      return;
    }

    const timeout = setTimeout(() => {
      // Re-checked on the way out: submitting between the keystroke and here
      // asks for this very query, and suggesting it again would answer the
      // committed search with a suggestion.
      if (value === askedRef.current) {
        return;
      }

      askedRef.current = value;

      dispatch(searchSetQuery({ query: value, autocomplete: true }));
    }, suggestDelayMs);

    return () => clearTimeout(timeout);
  }, [value, needsGeocoder, dispatch]);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const boxRef = useRef<HTMLDivElement | null>(null);

  const handleSearch = useCallback(
    (e: ChangeEvent<HTMLFormElement>) => {
      e.preventDefault();

      if (value.length < minQueryLength) {
        return;
      }

      // Enter is Show more once there is more — the only thing left for it to
      // do on a query the suggestions have already answered, so a grown list is
      // not shrunk back to one page by committing it. A query the box has moved
      // on to starts at one page instead: how far the last one was grown says
      // nothing about this one.
      const next = canShowMore
        ? limit + searchLimitStep
        : value === query
          ? limit
          : searchLimitStep;

      dispatch(searchSetQuery({ query: value, limit: next }));

      setLimit(next);
    },
    [canShowMore, dispatch, limit, query, value],
  );

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const { value } = e.currentTarget;

      setValue(value);

      // Only a query too short to suggest empties the list: above that the
      // suggestions replace it, and clearing first would flicker it shut.
      if (value.length < minQueryLength) {
        // The box holds no query any more, so nothing has been asked for —
        // whatever is typed next deserves a fresh look, the query just thrown
        // away included.
        askedRef.current = '';

        setLimit(searchLimitStep);

        // Takes the question back as well as the answers: it aborts a request
        // still in flight (`cancelActions`) and moves `search.query` on, so a
        // suggestion that already answered is refused instead of refilling the
        // list under an empty box. An empty query asks the geocoder nothing.
        if (query) {
          dispatch(searchSetQuery({ query: '' }));
        }

        if (results.length > 0) {
          dispatch(searchSetResults([]));
        }

        // Opened here, by the user emptying the box, rather than by the effect
        // below, which would also open it after a command pick empties it.
        if (
          !value &&
          (hasRecent ||
            hasPlaces ||
            (objectsActive.length > 0 && !window.fmEmbedded))
        ) {
          setOpen(true);
        }
      }
    },
    [dispatch, query, results.length, hasRecent, hasPlaces, objectsActive],
  );

  // After a pick that goes nowhere in the results: the box is emptied and the
  // lookup taken back, aborting one in flight. Left standing, its answer would
  // land a moment later and open the list over whatever was just opened.
  const spendQuery = useCallback(() => {
    setValue('');

    askedRef.current = '';

    setLimit(searchLimitStep);

    if (query) {
      dispatch(searchSetQuery({ query: '' }));
    }

    if (results.length > 0) {
      dispatch(searchSetResults([]));
    }

    setOpen(false);
  }, [dispatch, query, results.length]);

  // A pasted Freemap link is followed: a hash-only change is a new history
  // entry restored like Back/Forward, anything else loads the page.
  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      const target = window.fmEmbedded
        ? null
        : freemapLinkTarget(e.clipboardData.getData('text'));

      if (!target) {
        return;
      }

      e.preventDefault();

      spendQuery();

      inputRef.current?.blur();

      const { pathname, search, hash } = window.location;

      // Assigning the very URL shown would navigate nowhere.
      if (target !== pathname + search + hash) {
        trackMatomo(['trackEvent', 'Search', 'pasteLink']);

        window.location.assign(target);
      }
    },
    [spendQuery],
  );

  const handleSelect = useCallback(
    (eventKey: string | null) => {
      if (!eventKey) {
        return;
      }

      // A category is a checkbox, not a destination: the query stays, the list
      // stays up (`autoClose="outside"`), and only the tick changes.
      if (eventKey.startsWith('poi-')) {
        const key = eventKey.slice(4);

        trackMatomo(['trackEvent', 'Search', 'poi', key]);

        const index = objectsActive.findIndex((item) => sameFilter(item, key));

        if (!value) {
          setPoiShelf(shelfKeys);
        }

        dispatch(
          objectsSetFilter(
            index > -1
              ? objectsActive.toSpliced(index, 1)
              : [...objectsActive, key],
          ),
        );

        return;
      }

      if (eventKey.startsWith('event-')) {
        const event = eventMatches.find((e) => `event-${e.id}` === eventKey);

        if (event) {
          trackMatomo(['trackEvent', 'Search', 'event']);

          // As an event's link does: its layer on, to show it.
          if (!eventsLayerOnSelector(store.getState())) {
            dispatch(mapToggleLayer({ type: EVENTS_LAYER, enable: true }));
          }

          if (selectedEventId(store.getState()) === event.id) {
            // Its panel is up already, and pans only on a new selection.
            void panToUncovered(dispatch, event.startPoint, { ifHidden: true });
          } else {
            // Its panel pans it into view once in.
            dispatch(selectFeature({ type: 'event', id: event.id }));
          }
        }

        spendQuery();

        return;
      }

      if (eventKey.startsWith('saved-')) {
        const key = eventKey.slice(6);

        const place = savedPlaces.find((p) => p.key === key);

        if (place && choosePlace(key, 'search')) {
          // Shown as a found result, with its marker and panel; not
          // remembered among the recent ones.
          const result = placeResult(place);

          // Not the result fit, which the base map caps: closer in, never out.
          dispatch(
            mapRefocus({
              ...place.position,
              zoom: Math.max(store.getState().map.zoom, 15),
            }),
          );

          dispatch(
            searchSelectResult({
              result,
              details: pickShowsDetailsSelector(store.getState(), result),
              // Only out from under a panel that opens over it.
              focus: 'pan',
            }),
          );
        }

        spendQuery();

        return;
      }

      if (eventKey.startsWith('cmd-')) {
        const id = eventKey.slice(4);

        const match = commands.find(({ command }) => command.id === id);

        if (match) {
          trackMatomo(['trackEvent', 'Search', 'command', id]);

          for (const action of [match.command.action].flat()) {
            if (mapRefocus.match(action)) {
              noteMapMoved();
            }

            dispatch(action);
          }
        }

        spendQuery();

        return;
      }

      const fromRecent = eventKey.startsWith('recent-');

      const key = fromRecent ? eventKey.slice(7) : eventKey;

      const result = (fromRecent ? recent : results).find(
        (item) => stringifyFeatureId(item.id) === key,
      );

      if (result) {
        // Where a search ends now that suggestions answer most of them: an
        // Enter is the rarity, so counting one would count almost nothing.
        trackMatomo([
          'trackEvent',
          'Search',
          fromRecent ? 'recent' : 'pick',
          result.source,
        ]);

        dispatch(
          searchSelectResult({
            result,
            details: pickShowsDetailsSelector(store.getState(), result),
            // Looked up on the map in view, a point needs no zooming to; a
            // recent one may be far from it.
            focus:
              !fromRecent &&
              isLookupResult(result) &&
              resultExtentM(result) === 0
                ? 'pan'
                : true,
          }),
        );

        dispatch(searchRecentAdd(result));

        setPickedFor(value);
      }

      setOpen(false);
    },
    [
      commands,
      choosePlace,
      savedPlaces,
      eventMatches,
      results,
      value,
      recent,
      objectsActive,
      shelfKeys,
      spendQuery,
      dispatch,
      store,
    ],
  );

  const showMore = useCallback(() => {
    const next = limit + searchLimitStep;

    setLimit(next);

    // Straight out, with no debounce and no `autocomplete`: this is asked for
    // rather than guessed at, so a failure is worth saying out loud.
    dispatch(searchSetQuery({ query: value, limit: next }));
  }, [dispatch, limit, value]);

  // What the list was last opened for. The command matches are rebuilt
  // whenever the layers change, so without this a map switch would reopen a
  // list the user has already picked from and closed.
  const shownResultsRef = useRef(results);

  const shownCommandsRef = useRef('');

  const shownPoiRef = useRef('');

  const shownEventsRef = useRef('');

  const shownPlacesRef = useRef('');

  // Found by what is typed; an empty box lists them all, as the recent ones.
  const typedPlaces = value ? shownPlaces : NO_PLACES;

  useEffect(() => {
    const commandKey = commands.map(({ command }) => command.id).join();

    const placeKey = typedPlaces.map(({ place }) => place.key).join();

    const poiKey = poiMatches.map(({ category }) => category.key).join();

    const eventKey = eventMatches.map(({ id }) => id).join();

    if (
      results === shownResultsRef.current &&
      commandKey === shownCommandsRef.current &&
      placeKey === shownPlacesRef.current &&
      poiKey === shownPoiRef.current &&
      eventKey === shownEventsRef.current
    ) {
      return;
    }

    const newResults = results !== shownResultsRef.current;

    shownResultsRef.current = results;

    shownCommandsRef.current = commandKey;

    shownPlacesRef.current = placeKey;

    shownPoiRef.current = poiKey;

    shownEventsRef.current = eventKey;

    if (results.length) {
      const active = document.activeElement;

      if (!inputRef.current || active === inputRef.current) {
        setOpen(true);
      } else if (newResults && !holdsFocus(active)) {
        // Only for results that have just arrived. The categories land a chunk
        // fetch later, and a row of the open list holds the focus without
        // `holdsFocus` counting it — so taking the caret back for them would
        // pull the user out of the list they are arrowing through.
        // Otherwise nothing is being typed into — the map, a button, or
        // nothing at all has the focus — so take it back and show what
        // arrived. The map counts: its canvas is focusable, so
        // map-details results arrive with it holding the focus.
        inputRef.current.focus();
      }
      // Otherwise the user has moved on to something of their own. Suggestions
      // land a keystroke's delay plus a round trip later, so taking the caret
      // back here would pull it out of whatever they are filling in now.
    } else if (
      commands.length ||
      typedPlaces.length ||
      poiMatches.length ||
      eventMatches.length
    ) {
      // Answered for what is being typed, so the caret is in the box — unless
      // something else rebuilt the list (signing in, a layer going).
      if (!inputRef.current || document.activeElement === inputRef.current) {
        setOpen(true);
      }
    } else if (!emptyListShown) {
      // Emptied results under an empty box leave the recent searches and the
      // places up.
      setOpen(false);
      // setValue(''); TODO
    }
  }, [
    results,
    commands,
    typedPlaces,
    poiMatches,
    eventMatches,
    emptyListShown,
  ]);

  useEffect(() => {
    if (hidden || preventShortcut) {
      return;
    }

    const handler = (e: KeyboardEvent) => {
      if (inputRef.current) {
        if (
          e.code === 'F3' ||
          ((e.ctrlKey || e.metaKey) && e.code === 'KeyF')
        ) {
          inputRef.current.focus();

          e.preventDefault();
        } else if (
          inputRef.current === document.activeElement &&
          e.code === 'Escape'
        ) {
          // Escape dismisses the result list first, and only then the input.
          if (open) {
            setOpen(false);
          } else {
            inputRef.current.blur();
          }

          e.preventDefault();
        }
      }
    };

    document.addEventListener('keydown', handler);

    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [hidden, preventShortcut, open]);

  // A row's mouse-leave doesn't fire when the list closes under the pointer —
  // by Escape, by a click on the map, or by the caret.
  useEffect(() => {
    if (!open) {
      dispatch(searchSetHover(null));

      setPoiShelf([]);
    }
  }, [open, dispatch]);

  // Only while the caret is in the box does Enter reach the form: arrowing
  // into the list moves it, and Enter then picks the row it landed on.
  const [inputFocused, setInputFocused] = useState(false);

  const handleInputFocus = useCallback(() => {
    setInputFocused(true);

    // Only ever opens. The caret opens the list and then focuses the input, so
    // closing here would shut an empty box's list again on the way in.
    setOpen((open) => open || hasRows);
  }, [hasRows]);

  const handleInputBlur = useCallback(() => {
    setInputFocused(false);
  }, []);

  // Opening is driven by the input's focus and by arriving results; a request
  // to close is honoured whatever holds the focus — a click on the map leaves
  // it in the input, because the map swallows the `mousedown`. Only a click on
  // the search box itself keeps the list up: editing the query shouldn't
  // dismiss it, and the caret has a handler of its own.
  const handleToggle: DropdownProps['onToggle'] = (isOpen, meta) => {
    if (isOpen) {
      return;
    }

    const target = meta.originalEvent?.target;

    if (
      meta.source === 'rootClose' &&
      target instanceof Node &&
      boxRef.current?.contains(target)
    ) {
      return;
    }

    setOpen(false);
  };

  // The caret toggles the list. Refocusing the input on close would reopen it
  // right away through `handleInputFocus`, so only opening touches the focus.
  const handleCaretClick = useCallback(() => {
    if (open) {
      setOpen(false);
    } else {
      setOpen(true);

      inputRef.current?.focus();
    }
  }, [open]);

  let prevSource: SearchSource | undefined;

  return (
    <Form
      onSubmit={handleSearch}
      // Hiding is a class, not an inline style — bootstrap's display utilities
      // are `!important`, which an inline `display: none` loses to.
      className={clsx('gap-1 align-items-center', hidden ? 'd-none' : 'd-flex')}
    >
      {/* Closing is explicit in `handleSelect`, so that a category row — which
          is a checkbox — can decline to. */}
      <Dropdown
        as={ButtonGroup}
        show={open}
        autoClose="outside"
        onSelect={handleSelect}
        onToggle={handleToggle}
      >
        <Dropdown.Toggle as={HideArrow}>
          <InputGroup className="flex-nowrap" ref={boxRef}>
            <Form.Control
              type="search"
              className={classes.searchInput}
              onChange={handleChange}
              onPaste={handlePaste}
              value={value}
              placeholder={m?.search.placeholder}
              ref={inputRef}
              onFocus={handleInputFocus}
              onBlur={handleInputBlur}
              // The browser offers the queries submitted here before, in a list
              // of its own that covers the suggestions with stale entries.
              autoComplete="off"
            />

            {/* An empty box has nothing to submit, so the caret takes the
                button's place: it opens the list's own settings row. */}
            {results.length ||
            commands.length ||
            typedPlaces.length ||
            poiMatches.length ||
            eventMatches.length ||
            (!value && !window.fmEmbedded) ? (
              <Button variant="secondary" onClick={handleCaretClick}>
                {open ? <FaCaretUp /> : <FaCaretDown />}
              </Button>
            ) : needsGeocoder ? (
              // Coordinates, a bounding box, tile numbers and pasted GeoJSON are
              // all read here, so the box works offline; a query only the
              // geocoder could answer takes the mark in place of the button —
              // which is also what stops it being submitted.
              <InputGroup.Text>
                <OfflineBadge hint={m?.search.offlineHint} />
              </InputGroup.Text>
            ) : (
              <LongPressTooltip label={m?.search.buttonTitle}>
                {({ props }) => (
                  <Button
                    variant="secondary"
                    type="submit"
                    disabled={!value}
                    {...props}
                  >
                    <FaSearch />
                  </Button>
                )}
              </LongPressTooltip>
            )}
          </InputGroup>
        </Dropdown.Toggle>

        {/* A new query answers with a list of its own, so it starts at the
            top; Show more asks the same one for a longer list and keeps the
            place the row it was clicked from is in. */}
        <FmDropdownMenu
          className={classes.searchDropdown}
          scrollResetKey={query}
        >
          {shownPlaces.length > 0 && (
            <div className="dropdown-caption-divider">
              <Text k="search.places" />
            </div>
          )}

          {shownPlaces.map(({ place, positions }) => (
            <PlaceItem key={place.key} place={place} positions={positions} />
          ))}

          {shelfCategories.length > 0 && (
            <div className="dropdown-caption-divider">
              <Text k="tools.objects" />
            </div>
          )}

          {shelfCategories.map((category) => (
            <PoiItem
              key={category.key}
              category={category}
              positions={NO_POSITIONS}
              active={activeIndexOf(category.key) > -1}
            />
          ))}

          {functionMatches.length > 0 && (
            <div className="dropdown-caption-divider">
              <Text k="search.commands.caption" />
            </div>
          )}

          {functionMatches.map((match) => (
            <CommandItem key={match.command.id} match={match} />
          ))}

          {mapMatches.length > 0 && (
            <div className="dropdown-caption-divider">
              <Text k="mapLayers.layers" />
            </div>
          )}

          {mapMatches.map((match) => (
            <CommandItem key={match.command.id} match={match} />
          ))}

          {manualMatches.length > 0 && (
            <div className="dropdown-caption-divider">
              <Text k="mainMenu.manual" />
            </div>
          )}

          {manualMatches.map((match) => (
            <CommandItem key={match.command.id} match={match} />
          ))}

          {poiMatches.length > 0 && (
            <div className="dropdown-caption-divider">
              <Text k="tools.objects" />
            </div>
          )}

          {poiMatches.map(({ category, positions }) => (
            <PoiItem
              key={category.key}
              category={category}
              positions={positions}
              active={activeIndexOf(category.key) > -1}
            />
          ))}

          {eventMatches.length > 0 && (
            <div className="dropdown-caption-divider">
              {m?.mapLayers.letters[EVENTS_LAYER]}
            </div>
          )}

          {eventMatches.map((event) => (
            <EventSearchItem
              key={event.id}
              event={event}
              active={event.id === selectedEvent}
            />
          ))}

          {results.map((result) => {
            const id = stringifyFeatureId(result.id);

            // A source that names itself only when it shares the list: the
            // places are what the box is for, so on their own they carry no
            // caption — but under one they need theirs, or they read as more of
            // what the caption above announced.
            const divider =
              (commands.length > 0 ||
                shownPlaces.length > 0 ||
                poiMatches.length > 0 ||
                eventMatches.length > 0 ||
                !(
                  [
                    'nominatim-forward',
                    'bbox',
                    'coords',
                    'geojson',
                  ] as SearchSource[]
                ).includes(result.source)) &&
              prevSource !== result.source ? (
                <div className="dropdown-caption-divider">
                  <SourceName result={result} />
                </div>
              ) : null;

            prevSource = result.source;

            return (
              <Fragment key={id}>
                {divider}

                <ResultItem
                  eventKey={id}
                  result={result}
                  active={
                    selection?.type === 'search' &&
                    featureIdsEqual(result.id, selection.id)
                  }
                />
              </Fragment>
            );
          })}

          {recentShown && (
            <>
              <div className="dropdown-caption-divider">
                <Text k="search.recent" />
              </div>

              {recent.map((result) => {
                const id = stringifyFeatureId(result.id);

                return (
                  <ResultItem
                    key={id}
                    eventKey={`recent-${id}`}
                    result={result}
                    removable
                    // A place-name hit is a centroid until OSM answers.
                    disabled={!online && result.incomplete}
                    active={
                      selection?.type === 'search' &&
                      featureIdsEqual(result.id, selection.id)
                    }
                  />
                );
              })}
            </>
          )}

          {canShowMore && (
            <Dropdown.Item
              as="button"
              type="button"
              // The pointer acts on mousedown, because the click that follows
              // is not reliably delivered: with the caret outside the box —
              // which picking a result leaves it — the menu's own focus
              // handling swallows roughly every other one. `preventDefault`
              // keeps the focus wherever it was rather than moving it here.
              onMouseDown={(e) => {
                if (e.button !== 0) {
                  return;
                }

                e.preventDefault();

                showMore();
              }}
              // A click carrying no pointer (`detail === 0`) is the keyboard
              // activating the row, which arrowing down from the results must
              // still reach. One with a pointer behind it has already been
              // served above.
              onClick={(e) => {
                e.preventDefault();

                e.stopPropagation();

                if (e.detail === 0) {
                  showMore();
                }
              }}
            >
              <small>
                <Text k="search.showMore" />
              </small>

              {inputFocused && <kbd>Enter</kbd>}
            </Dropdown.Item>
          )}

          {!window.fmEmbedded && (
            <>
              {hasRows && <Dropdown.Divider />}

              <Dropdown.Item
                {...styleLink}
                // A modal of its own follows, which the list must not stay up
                // behind now that selecting no longer closes it.
                onClick={(e) => {
                  styleLink.onClick(e);

                  setOpen(false);
                }}
              >
                <FaPaintBrush />
                <MenuLabel>
                  <Text k="mapLayers.lookupStyle" />
                </MenuLabel>
              </Dropdown.Item>

              <Dropdown.Item
                href="#show=manual/search"
                onClick={(e) => {
                  e.preventDefault();

                  openManual('search');

                  setOpen(false);
                }}
              >
                <FaBook />
                <MenuLabel>
                  <Text k="mainMenu.manual" />
                </MenuLabel>
              </Dropdown.Item>
            </>
          )}
        </FmDropdownMenu>
      </Dropdown>
    </Form>
  );
}

function ResultItem({
  eventKey,
  result,
  active,
  disabled,
  removable,
}: {
  eventKey: string;
  result: SearchResult;
  active?: boolean;
  disabled?: boolean;
  /** A recent search, which the row can forget. */
  removable?: boolean;
}) {
  const dispatch = useDispatch();

  const remove = () => {
    trackMatomo(['trackEvent', 'Search', 'recentRemove', result.source]);

    dispatch(searchUnsetHover(result.id));

    dispatch(searchRecentRemove(result.id));
  };

  return (
    <Dropdown.Item
      eventKey={eventKey}
      onClick={preventDefault}
      onMouseEnter={() => dispatch(searchSetHover(result))}
      onMouseLeave={() => dispatch(searchUnsetHover(result.id))}
      // Arrowing through the list previews too, the focus being where the
      // pointer would be.
      onFocus={() => dispatch(searchSetHover(result))}
      onBlur={() => dispatch(searchUnsetHover(result.id))}
      {...(result.id.type === 'osm'
        ? {
            href: `#panel=${encodePanel({ type: 'osm', id: result.id })}`,
          }
        : ({ as: 'button', type: 'button' } as const))}
      active={active}
      disabled={disabled}
      onKeyDown={
        removable
          ? (e) => {
              if (e.key === 'Delete') {
                e.preventDefault();

                // The row goes, so the focus moves on to the one below it
                // (Lookup style at the latest) rather than drop out of the list.
                const items = [
                  ...(e.currentTarget
                    .closest('.dropdown-menu')
                    ?.querySelectorAll<HTMLElement>('.dropdown-item') ?? []),
                ];

                items[items.indexOf(e.currentTarget) + 1]?.focus();

                remove();
              }
            }
          : undefined
      }
    >
      <Result value={result} />

      {removable && (
        // A span, as the row is itself a link or a button; stopping the click
        // keeps it from picking the row. Padded and stretched for touch.
        // biome-ignore lint/a11y/useKeyWithClickEvents: the row takes Delete
        <span
          className="flex-shrink-0 align-self-stretch d-flex align-items-center p-1 me-n2 opacity-50"
          onClick={(e) => {
            e.preventDefault();

            e.stopPropagation();

            remove();
          }}
        >
          <FaTimes />
        </span>
      )}
    </Dropdown.Item>
  );
}

/** A POI category: a checkbox that switches it on the map. */
function PoiItem({
  category,
  positions,
  active,
}: {
  category: ObjectCategory;
  positions: number[];
  active: boolean;
}) {
  const img = resolveGenericName(
    osmTagToIconMapping,
    Object.fromEntries(
      category.tags.map(({ key, value }) => [key, value ?? '*']),
    ),
  );

  return (
    <Dropdown.Item
      as="button"
      type="button"
      eventKey={`poi-${category.key}`}
      active={active}
    >
      {/* Laid out as a result row is, so one icon column and one mark column
          run down the whole list. */}
      <div className={clsx('d-flex gap-2 align-items-center', classes.result)}>
        {img.length > 0 ? (
          <IconGlyph poi={img[0]} />
        ) : (
          <span
            className="flex-shrink-0"
            style={{ width: '1em', height: '1em' }}
          />
        )}

        <div className="flex-grow-1 text-truncate">
          <Highlight text={category.name} at={positions} />
        </div>

        <div className="flex-shrink-0">
          <Checkbox value={active} />
        </div>
      </div>
    </Dropdown.Item>
  );
}

function CommandItem({ match }: { match: CommandMatch }) {
  const { command } = match;

  const props = {
    eventKey: `cmd-${command.id}`,
    onClick: preventDefault,
    ...(command.href
      ? { href: command.href }
      : ({ as: 'button', type: 'button' } as const)),
  };

  const highlighted = <Highlight text={command.label} at={match.positions} />;

  const label = (
    <>
      {command.layerDef ? (
        <MapLayerItem def={command.layerDef} label={highlighted} truncate />
      ) : (
        <>
          {command.icon}

          <MenuLabel>{highlighted}</MenuLabel>
        </>
      )}

      {(command.experimental || command.badges) && (
        <MenuGutter>
          {command.experimental && <ExperimentalFunction />}

          {command.badges}
        </MenuGutter>
      )}
    </>
  );

  return command.requiresOnline || command.offline !== undefined ? (
    <OnlineOnlyItem {...props} offline={command.offline}>
      {label}
    </OnlineOnlyItem>
  ) : (
    <Dropdown.Item {...props}>{label}</Dropdown.Item>
  );
}

/**
 * The label with the characters the query matched picked out. One box, because
 * every row it goes in is a flex row with a gap: loose, each highlighted run
 * would be spaced off the next.
 */
function Highlight({ text, at }: { text: string; at: number[] }) {
  if (at.length === 0) {
    return <span>{text}</span>;
  }

  const matched = new Set(at);

  const parts: ReactNode[] = [];

  let from = 0;

  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || matched.has(i) !== matched.has(from)) {
      const part = text.slice(from, i);

      parts.push(matched.has(from) ? <b key={from}>{part}</b> : part);

      from = i;
    }
  }

  return <span>{parts}</span>;
}

function Result({ value }: { value: SearchResult }) {
  const tags = value.geojson.properties ?? {};

  const kinds = useGenericNameParts(value);

  const genericName = joinGenericNameParts(kinds);

  const language = useEffectiveChosenLanguage();

  // One shape for every source: what it is called, then what kind of thing it
  // is, then where it is. `getNameFromOsmElement` would fold the last into the
  // first — an element with only `addr:*` tags reads as if it were named after
  // its address — so the two are taken apart here.
  const name = value.address
    ? getOsmName(tags, language)
    : value.displayName || getOsmName(tags, language) || tags['ref'];

  const address = value.address ?? getOsmAddress(tags);

  const img = resolveGenericName(osmTagToIconMapping, tags);

  const nameRef = useRef<HTMLDivElement>(null);

  const addressRef = useRef<HTMLElement>(null);

  const [truncated, setTruncated] = useState(false);

  // Measured ahead of the hover: the tooltip decides on its first pointerenter.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new text can overflow without a resize
  useEffect(() => {
    const els = [nameRef.current, addressRef.current].filter(
      (el): el is HTMLElement => el !== null,
    );

    const measure = () => {
      setTruncated(els.some((el) => el.scrollWidth > el.clientWidth));
    };

    measure();

    const ro = new ResizeObserver(measure);

    for (const el of els) {
      ro.observe(el);
    }

    return () => ro.disconnect();
  }, [name, genericName, address]);

  const row = (props?: TooltipTargetProps) => (
    <div {...props} className={clsx('d-flex flex-column', classes.result)}>
      <div className="d-flex gap-2 align-items-center">
        {img.length > 0 ? (
          <IconGlyph poi={img[0]} />
        ) : (
          <span
            style={{
              width: '1em',
              height: '1em',
              display: 'inline-block',
              opacity: 0.25,
              backgroundColor: 'gray',
            }}
            className="flex-shrink-0"
          />
        )}

        {/* The name carries the emphasis, so the kind of thing reads the same
            whether it follows one or stands as the whole row — a list of
            unnamed features would otherwise be muted from top to bottom. */}
        <div className="flex-grow-1 text-truncate" ref={nameRef}>
          {name && <span className="fw-semibold">{name}</span>}

          {genericName ? (
            <span className={clsx(name && 'ms-2')}>{genericName}</span>
          ) : (
            !name && <Text k="general.unknown" />
          )}
        </div>

        <div className="flex-shrink-0" style={{ opacity: 0.25 }}>
          {value.id.type === 'osm'
            ? typeSymbol(
                value.id.elementType,
                value.geojson.type === 'Feature'
                  ? value.geojson.geometry
                  : undefined,
              )
            : value.id.type === 'wms' && tags['Shape']
              ? (wmsShapeSymbol[tags['Shape'] as string] ?? null)
              : null}
        </div>
      </div>

      {address && (
        <small className="ms-4 text-truncate" ref={addressRef}>
          {address}
        </small>
      )}
    </div>
  );

  // Always wrapped, so the row is never re-created under the observer above;
  // the props reach it only when something is cut, since they capture the
  // context menu and would cost a link row its "Open link in new tab".
  return (
    <LongPressTooltip
      label={
        <>
          {name && <div className="fw-semibold">{name}</div>}

          {kinds.length > 1 ? (
            <ul className="mb-0 ps-3">
              {kinds.map((kind) => (
                <li key={kind.text}>{kind.text}</li>
              ))}
            </ul>
          ) : (
            kinds[0] && <div>{kinds[0].text}</div>
          )}

          {address && <div>{address}</div>}
        </>
      }
    >
      {({ props }) => row(truncated ? props : undefined)}
    </LongPressTooltip>
  );
}
