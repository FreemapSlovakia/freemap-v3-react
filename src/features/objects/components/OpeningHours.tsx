import type { RootState } from '@app/store/store.js';
import { fetchCoveredCountries } from '@features/map/model/fetchCoveredCountries.js';
import {
  isKnownZone,
  offsetMinutes,
  zoneDifference,
  zonedWallClock,
} from '@features/weatherForecast/model/timeZone.js';
import tzLookup from '@photostructure/tz-lookup';
import { FollowMarker } from '@shared/components/Legend.js';
import { formatDuration } from '@shared/durationFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useCached } from '@shared/hooks/useCached.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import { useNow } from '@shared/hooks/useNow.js';
import { clamp } from '@shared/mathUtils.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import clsx from 'clsx';
import {
  Fragment,
  type PointerEvent,
  type ReactElement,
  useState,
} from 'react';
import { Badge, Button, Overlay, ProgressBar, Tooltip } from 'react-bootstrap';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useStore } from 'react-redux';
import {
  allDayState,
  atMinute,
  firstWeekday,
  getOpeningDays,
  getOpeningStatus,
  type OpeningDay,
  type OpeningSegment,
  type OpeningSpan,
  type OpeningState,
  type OpeningStatus,
  parseOpeningHours,
  weekStart,
} from '../openingHours.js';
import type { ObjectsMessages } from '../translations/ObjectsMessages.js';
import { useObjectsMessages } from '../translations/useObjectsMessages.js';

const DAYS = 7;

/** Farther changes are told by their time alone. */
const COUNTDOWN_MINUTES = 180;

/** Where many public holidays are regional, which we don't look up. */
const REGIONAL_HOLIDAYS = ['au', 'ca', 'ch', 'de', 'es', 'gb', 'us'];

const SOON_MINUTES = 60;

const DAY_MINUTES = 24 * 60;

/** What a pointer reads the bar in, a pixel of it being about as much. */
const READ_STEP = 5;

/** How near now a pointer reads it exactly, in minutes. */
const NOW_SNAP = 10;

const TIME: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };

const PADDED_TIME: Intl.DateTimeFormatOptions = { ...TIME, hour: '2-digit' };

/** 08:05 on a 24-hour clock, 8:05 AM on a 12-hour one. */
function useTimeFormat(): Intl.DateTimeFormat {
  const format = useDateTimeFormat(TIME);

  const padded = useDateTimeFormat(PADDED_TIME);

  return format.resolvedOptions().hour12 ? format : padded;
}

function isMidnight(date: Date): boolean {
  return date.getHours() === 0 && date.getMinutes() === 0;
}

/** Whether a closing time is written as 24:00 of the day it ends. */
function endsDay(format: Intl.DateTimeFormat, end: Date): boolean {
  return !format.resolvedOptions().hour12 && isMidnight(end);
}

function formatEnd(format: Intl.DateTimeFormat, end: Date): string {
  return endsDay(format, end) ? '24:00' : format.format(end);
}

/** Half-side of the box standing for the place, in degrees — about 11 m. */
const EPS = 0.0001;

function zoneAt({ lat, lon }: LatLon): string | null {
  try {
    const zone = tzLookup(lat, lon);

    return isKnownZone(zone) ? zone : null;
  } catch {
    return null;
  }
}

function evaluate(
  value: string,
  { lat, lon }: LatLon,
  country: string | undefined,
  now: number,
) {
  const zone = zoneAt({ lat, lon });

  const instant = new Date(now);

  const offset = offsetMinutes(instant, zone) - offsetMinutes(instant, null);

  const wallNow = zonedWallClock(instant, zone);

  const schedule = parseOpeningHours(
    value,
    { lat, lon, country, offsetMinutes: offset },
    wallNow,
  );

  return (
    schedule && {
      wallNow,
      difference: zoneDifference(zone, instant),
      status: getOpeningStatus(schedule, wallNow),
      days: getOpeningDays(
        schedule,
        weekStart(wallNow, firstWeekday(country)),
        DAYS,
      ),
      coversHolidays: schedule.coversHolidays,
      knowsHolidays: schedule.holidays !== undefined,
      ignoresPublicHolidays: schedule.ignoresPublicHolidays,
      ignoresSchoolHolidays: schedule.ignoresSchoolHolidays,
    }
  );
}

function statusColor({ state, next }: OpeningStatus): string {
  return state === 'unknown' || state === 'openEnd'
    ? 'secondary'
    : next && next.minutes <= SOON_MINUTES
      ? 'warning'
      : state === 'open'
        ? 'success'
        : 'danger';
}

type OpeningMessages = ObjectsMessages['openingHours'];

function stateLabel(t: OpeningMessages, state: OpeningState): string {
  return {
    open: t.open,
    closed: t.closed,
    unknown: t.conditional,
    openEnd: t.probablyOpen,
  }[state];
}

function formatSpan(
  format: Intl.DateTimeFormat,
  { start, end, state }: OpeningSpan,
): string {
  return state === 'openEnd'
    ? `${format.format(start)}+`
    : `${format.format(start)}–${formatEnd(format, end)}`;
}

/** What a time of the day falls in; closed over midnight has one end only. */
function describeSegment(
  t: OpeningMessages,
  format: Intl.DateTimeFormat,
  segment: OpeningSegment,
): string {
  const { state, from, to, start, end } = segment;

  const label = stateLabel(t, state);

  if (from === 0 && to === DAY_MINUTES) {
    return label;
  }

  if (state === 'closed' && to === DAY_MINUTES) {
    return t.closedFrom({ time: format.format(start) });
  }

  if (state === 'closed' && from === 0) {
    return t.closedUntil({ time: format.format(end) });
  }

  return `${label} ${formatSpan(format, segment)}`;
}

const SEGMENT_VARIANTS: Record<OpeningState, string> = {
  open: 'success',
  closed: 'transparent',
  unknown: 'secondary',
  openEnd: 'secondary',
};

/**
 * A day from 0 to 24 h with its open times filled and now marked; a mouse or
 * pen over it reads the time there and the hours it falls in.
 */
function DayBar({ day, now }: { day: OpeningDay; now?: Date }): ReactElement {
  const t = useObjectsMessages()?.openingHours;

  const timeFormat = useTimeFormat();

  const [marker, setMarker] = useState<HTMLElement | null>(null);

  const [at, setAt] = useState<number | null>(null);

  const nowMinutes = now && now.getHours() * 60 + now.getMinutes();

  const percent = (minutes: number) => `${(minutes / DAY_MINUTES) * 100}%`;

  const read = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();

    const minutes = ((e.clientX - rect.left) / rect.width) * DAY_MINUTES;

    setAt(
      nowMinutes !== undefined && Math.abs(minutes - nowMinutes) <= NOW_SNAP
        ? nowMinutes
        : clamp(
            Math.round(minutes / READ_STEP) * READ_STEP,
            0,
            DAY_MINUTES - READ_STEP,
          ),
    );
  };

  const reading = () => {
    const segment = day.segments.find((s) => at !== null && at < s.to);

    if (at === null || !segment || !t) {
      return null;
    }

    const time = timeFormat.format(atMinute(day.date, at));

    return [
      at === nowMinutes ? t.now({ time }) : time,
      describeSegment(t, timeFormat, segment),
    ].join(' · ');
  };

  return (
    // The padding makes the thin bar easier to point at.
    <div
      className="py-1"
      onPointerEnter={read}
      onPointerMove={read}
      onPointerLeave={() => setAt(null)}
    >
      <div className="position-relative">
        <ProgressBar style={{ height: '0.5rem' }}>
          {day.segments.map((segment) => (
            <ProgressBar
              key={segment.from}
              variant={SEGMENT_VARIANTS[segment.state]}
              max={DAY_MINUTES}
              now={segment.to - segment.from}
            />
          ))}
        </ProgressBar>

        {nowMinutes !== undefined && (
          <div
            className="position-absolute"
            style={{
              left: percent(nowMinutes),
              width: '3px',
              marginLeft: '-1.5px',
              top: '-3px',
              bottom: '-3px',
              backgroundColor: 'var(--bs-emphasis-color)',
              outline: '1px solid var(--bs-body-bg)',
            }}
          />
        )}

        <span
          ref={setMarker}
          className="position-absolute top-0 bottom-0"
          style={{ left: percent(at ?? 0) }}
        />
      </div>

      {marker && (
        <Overlay
          target={marker}
          show={at !== null}
          placement="top"
          flip
          // A fade would outlive the reading.
          transition={false}
        >
          {({ popper, ...props }) => (
            <Tooltip {...props}>
              <FollowMarker popper={popper} at={at} />
              {reading()}
            </Tooltip>
          )}
        </Overlay>
      )}
    </div>
  );
}

type Props = {
  /** The `opening_hours` tag. */
  value: string;
  coords: LatLon;
};

/** Whether the place is open right now, by its own clock, and its week. */
export default function OpeningHours({
  value,
  coords,
}: Props): ReactElement | null {
  const om = useObjectsMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const [expanded, setExpanded] = useState(false);

  // Often, as the timer isn't aligned to minutes and may sleep in background.
  const now = Math.floor(useNow(10_000) / 60_000) * 60_000;

  const { lat, lon } = coords;

  const store = useStore<RootState>();

  const countries = useCached(`opening-hours-country:${lat},${lon}`, () =>
    fetchCoveredCountries(store.getState, [
      lon - EPS,
      lat - EPS,
      lon + EPS,
      lat + EPS,
    ]),
  );

  const timeFormat = useTimeFormat();

  const weekdayFormat = useDateTimeFormat({ weekday: 'short' });

  const dateFormat = useDateTimeFormat({ day: 'numeric', month: 'numeric' });

  // A holiday rule can turn open to closed, so such hours wait for the country.
  if (!om || (countries.state === 'loading' && /\b(PH|SH)\b/.test(value))) {
    return null;
  }

  // Until it is found, or if it isn't, only the holidays are left out.
  const country =
    countries.state === 'done' ? countries.data[0]?.toLowerCase() : undefined;

  const result = evaluate(value, { lat, lon }, country, now);

  if (!result) {
    return null;
  }

  const {
    status,
    days,
    wallNow,
    difference,
    coversHolidays,
    knowsHolidays,
    ignoresPublicHolidays,
    ignoresSchoolHolidays,
  } = result;

  const { state, next, comment, lasting } = status;

  const t = om.openingHours;

  const todayIndex = days.findLastIndex((day) => day.date <= wallNow);

  const today = days[todayIndex]!;

  const nextText = () => {
    if (!next) {
      return undefined;
    }

    const before = new Date(next.at.getTime() - 1);

    const closing = next.to === 'closed';

    const day =
      // Midnight ends today rather than starting tomorrow.
      before.toDateString() === wallNow.toDateString()
        ? ''
        : `${(next.minutes < 6 * 1440 ? weekdayFormat : dateFormat).format(
            closing && endsDay(timeFormat, next.at) ? before : next.at,
          )} `;

    const time = closing
      ? formatEnd(timeFormat, next.at)
      : timeFormat.format(next.at);

    return next.to === 'open'
      ? t.opens({ day, time })
      : next.to === 'closed'
        ? t.closes({ day, time })
        : t.changes({ state: stateLabel(t, next.to), day, time });
  };

  const details = [
    nextText(),
    next &&
      next.minutes <= COUNTDOWN_MINUTES &&
      t.inTime({ duration: formatDuration(next.minutes * 60, language) }),
    state === 'openEnd' && t.noClosingTime,
    comment !== today.holiday && comment,
  ].filter(Boolean);

  const color = statusColor(status);

  const alwaysOpen = state === 'open' && lasting;

  // A bare condition or a place closed for good has no week to show.
  const hasWeek =
    !alwaysOpen &&
    days.some(
      (day) => !allDayState(day) || allDayState(day) !== allDayState(today),
    );

  const holidayText = (day: OpeningDay) =>
    day.holiday &&
    (coversHolidays ? day.holiday : t.mayDiffer({ holiday: day.holiday }));

  const headline = (
    <>
      <Badge bg={color} text={color === 'warning' ? 'dark' : undefined}>
        {alwaysOpen ? t.alwaysOpen : stateLabel(t, state)}
      </Badge>{' '}
      {details.join(' · ')}
    </>
  );

  return (
    <div className="mb-3">
      {hasWeek ? (
        <Button
          variant="link"
          className="d-flex flex-wrap w-100 align-items-center column-gap-2 row-gap-1 p-0 text-start text-body text-decoration-none"
          onClick={() => {
            setExpanded(!expanded);

            if (!expanded) {
              trackMatomo(['trackEvent', 'Objects', 'openingHours']);
            }
          }}
        >
          {/* Without a basis, so a long one wraps inside its row. */}
          <span style={{ flex: '1 1 0' }}>{headline}</span>

          {expanded ? <FaChevronUp /> : <FaChevronDown />}

          {!expanded && (
            <div className="w-100">
              <DayBar day={today} now={wallNow} />

              <div className="d-flex justify-content-between small text-body-secondary">
                {[0, 6, 12, 18, 24].map((hour) => (
                  <span key={hour}>{hour}</span>
                ))}
              </div>
            </div>
          )}
        </Button>
      ) : (
        <div>{headline}</div>
      )}

      {hasWeek && expanded && (
        <div
          className="mt-2 small d-grid column-gap-2 row-gap-1 align-items-center"
          style={{ gridTemplateColumns: 'auto 1fr auto' }}
        >
          {days.map((day, i) => {
            const dayState = allDayState(day);

            return (
              <Fragment key={day.date.getTime()}>
                <span
                  className={clsx(
                    i === todayIndex && 'fw-bold',
                    day.holiday
                      ? 'text-danger'
                      : i < todayIndex && 'text-body-secondary',
                  )}
                >
                  {weekdayFormat.format(day.date)}
                </span>

                <DayBar
                  day={day}
                  now={i === todayIndex ? wallNow : undefined}
                />

                <span
                  className={clsx(
                    i === todayIndex && 'fw-bold',
                    i < todayIndex && 'text-body-secondary',
                  )}
                >
                  {dayState
                    ? dayState === 'open'
                      ? t.allDay
                      : stateLabel(t, dayState)
                    : day.spans.length === 0
                      ? t.closed
                      : day.spans.map((span) => (
                          <span key={span.start.getTime()} className="d-block">
                            <span className="text-nowrap">
                              {formatSpan(timeFormat, span)}
                            </span>

                            {span.state === 'unknown' && (
                              <span className="d-block text-body-secondary">
                                {t.conditional}
                              </span>
                            )}
                          </span>
                        ))}
                </span>

                {day.holiday && (
                  <span
                    className="text-danger lh-sm mb-2"
                    // Closer to its own day than to the next one.
                    style={{ gridColumn: '2 / -1', marginTop: '-0.25rem' }}
                  >
                    {holidayText(day)}
                  </span>
                )}
              </Fragment>
            );
          })}
        </div>
      )}

      {!expanded && today.holiday && (
        <div className="small text-body-secondary">{holidayText(today)}</div>
      )}

      {countries.state !== 'loading' && (
        <div className="small text-body-secondary">
          {(ignoresPublicHolidays || (expanded && !knowsHolidays)) && (
            <div>{t.holidaysUnknown}</div>
          )}

          {expanded &&
            knowsHolidays &&
            country &&
            REGIONAL_HOLIDAYS.includes(country) && (
              <div>{t.regionalHolidaysUnknown}</div>
            )}

          {ignoresSchoolHolidays && <div>{t.schoolHolidaysUnknown}</div>}
        </div>
      )}

      {difference && !alwaysOpen && (
        <div className="small text-body-secondary">
          {t.localTime({ time: timeFormat.format(wallNow), difference })}
        </div>
      )}
    </div>
  );
}
