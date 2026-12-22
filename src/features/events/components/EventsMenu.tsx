import { setActiveModal } from '@app/store/actions.js';
import { useManualAction } from '@features/documents/hooks/useManualAction.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { mapToggleLayer } from '@features/map/model/actions.js';
import { LEGEND_ITEM } from '@shared/colorizers/components/legendToggleOption.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import {
  Action,
  ResponsiveActions,
} from '@shared/components/ResponsiveActions.js';
import { Toolbar } from '@shared/components/Toolbar.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useLayerToolbar } from '@shared/hooks/useLayerToolbar.js';
import { useScrollClasses } from '@shared/hooks/useScrollClasses.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { type ReactElement, useEffect } from 'react';
import { Button, ButtonGroup, ButtonToolbar, Dropdown } from 'react-bootstrap';
import {
  FaAngleLeft,
  FaAngleRight,
  FaBan,
  FaBell,
  FaCalendarAlt,
  FaCalendarPlus,
  FaChild,
  FaDog,
  FaEraser,
  FaFilter,
  FaHourglassHalf,
  FaMountain,
  FaPalette,
  FaPlus,
  FaRegCheckSquare,
  FaRegClock,
  FaRegSquare,
  FaRoute,
  FaRulerHorizontal,
  FaTimes,
  FaUser,
} from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import {
  EVENTS_LAYER,
  eventsColorizeBy,
  eventsSetFilter,
  eventsToggleLegend,
} from '../model/actions.js';
import {
  type EventsColorizeBy,
  EventsColorizeBySchema,
} from '../model/colorize.js';
import { isFilterEmpty } from '../model/filter.js';
import { fromSavedFilter } from '../model/savedFilters.js';
import {
  eventsSavedFilterPicked,
  eventsSavedFiltersLoad,
  selectAppliedSavedFilter,
  selectSavedFilters,
} from '../model/savedFiltersSlice.js';
import { useEventsMessages } from '../translations/useEventsMessages.js';
import { DIFFICULTY_ICON } from './difficultyIcons.js';
import { EventsLegend } from './EventsLegend.js';

const CLEAR_ITEM = 'clear';

const COLORIZE_ICONS: Record<EventsColorizeBy, ReactElement> = {
  when: <FaRegClock />,
  mine: <FaUser />,
  transport: <FaRoute />,
  distance: <FaRulerHorizontal />,
  duration: <FaHourglassHalf />,
  ascent: <FaMountain />,
  difficulty: DIFFICULTY_ICON,
  dogs: <FaDog />,
  children: <FaChild />,
};

/** The events layer's toolbar. */
export default function EventsMenu(): ReactElement {
  const sc = useScrollClasses('horizontal');

  const m = useMessages();

  const em = useEventsMessages();

  const dispatch = useDispatch();

  const manualAction = useManualAction();

  const filterActive = useAppSelector(
    ({ eventsSettings: { filter } }) => !isFilterEmpty(filter),
  );

  const userId = useAppSelector((state) => state.auth.user?.id);

  const loggedIn = userId !== undefined;

  const savedFilters = useAppSelector(selectSavedFilters);

  useEffect(() => {
    if (userId !== undefined) {
      dispatch(eventsSavedFiltersLoad());
    }
  }, [dispatch, userId]);

  // The button is named after it.
  const applied = useAppSelector(selectAppliedSavedFilter);

  const colorizeBy = useAppSelector((state) => state.eventsSettings.colorizeBy);

  const showLegend = useAppSelector((state) => state.eventsSettings.showLegend);

  const { shown, hidden, setHidden, collapsible, closable } = useLayerToolbar(
    'fm.eventsMenu.collapsed',
  );

  return (
    <>
      {shown && (
        <div className="fm-ib-scroller fm-ib-scroller-top" ref={sc}>
          <div />

          <Toolbar className="mt-2">
            <ButtonToolbar>
              <LongPressTooltip
                label={m?.mapLayers.letters[EVENTS_LAYER]}
                priority={5}
              >
                {({ props, label, labelClassName }) => (
                  <span
                    className="align-self-center d-inline-flex align-items-center gap-2 px-1 py-2 my-n2"
                    {...props}
                  >
                    <FaCalendarAlt />
                    <span className={labelClassName}>{label}</span>
                  </span>
                )}
              </LongPressTooltip>

              {!hidden && (
                <Dropdown
                  as={ButtonGroup}
                  onSelect={(key) => {
                    if (key === CLEAR_ITEM) {
                      trackMatomo(['trackEvent', 'Events', 'clearFilter']);

                      dispatch(eventsSetFilter({}));

                      // An empty saved filter is picked, not set.
                      dispatch(eventsSavedFilterPicked(null));

                      return;
                    }

                    const saved = savedFilters?.find(
                      (s) => String(s.id) === key,
                    );

                    if (saved) {
                      trackMatomo(['trackEvent', 'Events', 'applySavedFilter']);

                      dispatch(eventsSetFilter(fromSavedFilter(saved.filter)));

                      dispatch(eventsSavedFilterPicked(saved.id));
                    }
                  }}
                >
                  <LongPressTooltip
                    label={applied?.name ?? em?.menu.filter}
                    priority={3}
                  >
                    {({ props, label, labelClassName }) => (
                      <Button
                        variant="secondary"
                        active={filterActive}
                        onClick={() =>
                          dispatch(setActiveModal({ type: 'events-filter' }))
                        }
                        {...props}
                      >
                        <FaFilter />
                        <span className={labelClassName}>{label}</span>
                      </Button>
                    )}
                  </LongPressTooltip>

                  <Dropdown.Toggle split variant="secondary" />

                  <FmDropdownMenu>
                    {loggedIn &&
                      savedFilters?.map((saved) => (
                        <Dropdown.Item
                          as="button"
                          key={saved.id}
                          eventKey={String(saved.id)}
                          active={saved.id === applied?.id}
                        >
                          <MenuLabel>{saved.name}</MenuLabel>

                          {saved.notify && (
                            <MenuGutter>
                              <FaBell />
                            </MenuGutter>
                          )}
                        </Dropdown.Item>
                      ))}

                    {loggedIn && Boolean(savedFilters?.length) && (
                      <Dropdown.Divider />
                    )}

                    <Dropdown.Item
                      as="button"
                      eventKey={CLEAR_ITEM}
                      disabled={!filterActive && !applied}
                    >
                      <FaEraser />
                      <MenuLabel>{em?.menu.clearFilter}</MenuLabel>
                    </Dropdown.Item>
                  </FmDropdownMenu>
                </Dropdown>
              )}

              {!hidden && (
                <Dropdown
                  onSelect={(key) => {
                    if (key === LEGEND_ITEM) {
                      dispatch(eventsToggleLegend());

                      return;
                    }

                    trackMatomo([
                      'trackEvent',
                      'Events',
                      'colorize',
                      key ?? 'none',
                    ]);

                    dispatch(
                      eventsColorizeBy(
                        key === 'none' ? null : (key as EventsColorizeBy),
                      ),
                    );
                  }}
                >
                  <LongPressTooltip
                    label={
                      colorizeBy
                        ? em?.colorize.modes[colorizeBy]
                        : em?.colorize.none
                    }
                    name={em?.colorize.by}
                    priority={3}
                  >
                    {({ props, label, labelClassName }) => (
                      <Dropdown.Toggle variant="secondary" {...props}>
                        <FaPalette />
                        <span className={labelClassName}>{label}</span>
                      </Dropdown.Toggle>
                    )}
                  </LongPressTooltip>

                  <FmDropdownMenu>
                    {colorizeBy && (
                      <>
                        <Dropdown.Item
                          as="button"
                          eventKey={LEGEND_ITEM}
                          active={showLegend}
                        >
                          {showLegend ? <FaRegCheckSquare /> : <FaRegSquare />}
                          <MenuLabel>{em?.colorize.legend}</MenuLabel>
                        </Dropdown.Item>

                        <Dropdown.Divider />
                      </>
                    )}

                    <Dropdown.Item
                      as="button"
                      eventKey="none"
                      active={!colorizeBy}
                    >
                      <FaBan />
                      <MenuLabel>{em?.colorize.none}</MenuLabel>
                    </Dropdown.Item>

                    {EventsColorizeBySchema.options.map((by) => (
                      <Dropdown.Item
                        as="button"
                        eventKey={by}
                        key={by}
                        active={colorizeBy === by}
                      >
                        {COLORIZE_ICONS[by]}
                        <MenuLabel>{em?.colorize.modes[by]}</MenuLabel>
                      </Dropdown.Item>
                    ))}
                  </FmDropdownMenu>
                </Dropdown>
              )}

              {!hidden && loggedIn && (
                <LongPressTooltip label={em?.menu.newEvent} priority={3}>
                  {({ props, label, labelClassName }) => (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        dispatch(setActiveModal({ type: 'event-form' }))
                      }
                      {...props}
                    >
                      <FaPlus />
                      <span className={labelClassName}>{label}</span>
                    </Button>
                  )}
                </LongPressTooltip>
              )}

              {!hidden && (
                <ResponsiveActions toggleLabel={m?.general.actions}>
                  {loggedIn && (
                    <Action
                      label={em?.menu.calendar}
                      icon={<FaCalendarPlus />}
                      showFrom="never"
                      onClick={() =>
                        dispatch(setActiveModal({ type: 'events-calendar' }))
                      }
                    />
                  )}

                  {!window.fmEmbedded && <Action {...manualAction('events')} />}
                </ResponsiveActions>
              )}

              <ButtonGroup>
                {collapsible && (
                  <LongPressTooltip
                    label={hidden ? m?.general.expand : m?.general.collapse}
                  >
                    {({ props }) => (
                      <Button
                        variant="dark"
                        onClick={() => setHidden((hidden) => !hidden)}
                        {...props}
                      >
                        {hidden ? <FaAngleRight /> : <FaAngleLeft />}
                      </Button>
                    )}
                  </LongPressTooltip>
                )}

                {!hidden && closable && (
                  <LongPressTooltip label={m?.general.close}>
                    {({ props }) => (
                      <Button
                        variant="dark"
                        onClick={() =>
                          dispatch(
                            mapToggleLayer({
                              type: EVENTS_LAYER,
                              enable: false,
                            }),
                          )
                        }
                        {...props}
                      >
                        <FaTimes />
                      </Button>
                    )}
                  </LongPressTooltip>
                )}
              </ButtonGroup>
            </ButtonToolbar>
          </Toolbar>
        </div>
      )}

      {colorizeBy && showLegend && <EventsLegend />}
    </>
  );
}
