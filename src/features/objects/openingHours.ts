import OpeningHoursParser from 'opening_hours';

/**
 * Every `Date` here is a wall-clock one: its local
 * (browser zone) fields read the time at the place, as the parser knows only
 * the browser's zone.
 */

const MINUTE = 60_000;

const DAY_MINUTES = 24 * 60;

/** Days around now a value must be readable for: the week shown and a night. */
const PROBE_DAYS = 9;

/** The parser's own comment on a time like `10:00+`, not one from the tag. */
const OPEN_END_COMMENT = /^Specified as open end/;

export type OpeningPlace = {
  lat: number;
  lon: number;
  /** Lowercase ISO code; `undefined` where it couldn't be found. */
  country: string | undefined;
  /** How far the place's clock is ahead of the browser's. */
  offsetMinutes: number;
};

export type OpeningState = 'open' | 'closed' | 'unknown' | 'openEnd';

/** `unknown` is open on a condition, `openEnd` past an opening without a closing. */
export type OpeningSpan = { start: Date; end: Date; state: OpeningState };

/** A part of one day, in its minutes; the span is whole, so may reach out of it. */
export type OpeningSegment = OpeningSpan & { from: number; to: number };

export type OpeningDay = {
  date: Date;
  /** The whole day, closed times included. */
  segments: OpeningSegment[];
  /** What to write: a night's hours whole on the day they start. */
  spans: OpeningSpan[];
  holiday: string | undefined;
};

export type OpeningStatus = {
  state: OpeningState;
  comment: string | undefined;
  /** The next opening or closing, if one comes within a year. */
  next: { at: Date; to: OpeningState; minutes: number } | undefined;
  /** Whether the state is known to stay for the year. */
  lasting: boolean;
};

export type OpeningSchedule = {
  value: OpeningHoursParser;
  holidays: OpeningHoursParser | undefined;
  /** Whether the tag itself says what applies on public holidays. */
  coversHolidays: boolean;
  /** Whether rules for public or school holidays had to be left out. */
  ignoresPublicHolidays: boolean;
  ignoresSchoolHolidays: boolean;
};

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Followed by an even number of quotes, so not within a comment. */
const UNQUOTED = '(?=(?:[^"]*"[^"]*")*[^"]*$)';

const RULE_SEPARATOR = new RegExp(`(;|\\|\\|)${UNQUOTED}`);

const COMMA = new RegExp(`,${UNQUOTED}`);

/** A rule past its days: a comma and a day after it start another rule. */
const HAS_HOURS =
  /\d:\d\d|24\/7|"|\b(?:off|closed|open|unknown|dawn|sunrise|sunset|dusk)\b|\b(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\s+\d/;

/** Splits `Mo,Tu 08:00-12:00,13:00-15:00, PH off` to its rules' list items. */
function splitRules(rules: string): string[][] {
  const result: string[][] = [];

  for (const item of rules.split(COMMA)) {
    const last = result.at(-1);

    if (last && !(HAS_HOURS.test(last.join()) && /^\s*[A-Z]/.test(item))) {
      last.push(item);
    } else {
      result.push([item]);
    }
  }

  return result;
}

/**
 * Drops what only the given (`PH`, `SH` or both as `PH|SH`) holiday calendars
 * can evaluate: the holiday from a list of days, else its whole rule.
 */
function withoutHolidays(value: string, kinds: string): string {
  const holiday = new RegExp(`^\\s*(?:${kinds})\\b(.*)$`, 's');

  const strip = (items: string[]): string | undefined => {
    const kept: string[] = [];

    for (const item of items) {
      const rest = holiday.exec(item)?.[1];

      if (rest === undefined) {
        kept.push(item);
      } else if (rest.trim()) {
        // The list's last day carries the hours of all.
        if (kept.length === 0) {
          return undefined;
        }

        kept.push(kept.pop()! + rest);
      }
    }

    return kept.length > 0 ? kept.join() : undefined;
  };

  // Separators are at the odd indexes.
  const parts = value.split(RULE_SEPARATOR);

  let result = '';

  for (let i = 0; i < parts.length; i += 2) {
    const rules = splitRules(parts[i]!)
      .map(strip)
      .filter((rule) => rule !== undefined)
      .join();

    if (rules) {
      result += (result && parts[i - 1]!) + rules;
    }
  }

  return result;
}

function parse(value: string, place: OpeningPlace, now: Date) {
  const parser = new OpeningHoursParser(value, {
    lat: String(place.lat),
    // Moves sunrise and sunset, which the parser reads in the browser's zone.
    lon: String(place.lon - place.offsetMinutes / 4),
    address: { country_code: place.country },
  });

  // A missing holiday calendar throws only once evaluated.
  parser.getOpenIntervals(addDays(now, -PROBE_DAYS), addDays(now, PROBE_DAYS));

  return parser;
}

function tryParse(...args: Parameters<typeof parse>) {
  try {
    return parse(...args);
  } catch {
    return undefined;
  }
}

/** `null` for a value that can't be read. */
export function parseOpeningHours(
  value: string,
  place: OpeningPlace,
  now: Date,
): OpeningSchedule | null {
  const holidays = place.country ? tryParse('PH', place, now) : undefined;

  // Most countries have no calendar of school holidays, some none at all.
  for (const ignored of ['', 'SH', 'PH|SH']) {
    const readable = ignored ? withoutHolidays(value, ignored) : value;

    const parser = tryParse(readable, place, now);

    if (parser) {
      return {
        value: parser,
        holidays,
        coversHolidays: /\bPH\b/.test(readable),
        ignoresPublicHolidays: /\bPH\b/.test(value) && ignored === 'PH|SH',
        ignoresSchoolHolidays: /\bSH\b/.test(value) && ignored !== '',
      };
    }
  }

  return null;
}

function unknownState(comment: string | undefined): OpeningState {
  return comment !== undefined && OPEN_END_COMMENT.test(comment)
    ? 'openEnd'
    : 'unknown';
}

/** By the fields, as the browser's zone may switch DST where the place's doesn't. */
function fieldsTime(date: Date): number {
  return Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
  );
}

/** By intervals, as the parser's `getState` forgets an open end once past it. */
function stateAt(
  value: OpeningHoursParser,
  at: Date,
): { state: OpeningState; comment: string | undefined } {
  const interval = value
    .getOpenIntervals(addDays(at, -1), new Date(at.getTime() + MINUTE))
    .find(([start, end]) => start <= at && end > at);

  const comment = interval ? interval[3] : value.getComment(at);

  return {
    state: !interval ? 'closed' : interval[2] ? unknownState(comment) : 'open',
    comment:
      comment !== undefined && OPEN_END_COMMENT.test(comment)
        ? undefined
        : comment,
  };
}

/** The next change, and how many days ahead could be searched for it. */
function findNextChange(value: OpeningHoursParser, now: Date) {
  // School holidays are known only some time ahead; past that it throws.
  for (const days of [366, 90, PROBE_DAYS]) {
    try {
      return { at: value.getNextChange(now, addDays(now, days)), days };
    } catch {
      // Tried nearer.
    }
  }

  return { at: undefined, days: 0 };
}

export function getOpeningStatus(
  { value }: OpeningSchedule,
  now: Date,
): OpeningStatus {
  const { state, comment } = stateAt(value, now);

  const { at, days } = findNextChange(value, now);

  return {
    state,
    comment,
    // A condition or an open end has no change worth telling.
    next:
      at && (state === 'open' || state === 'closed')
        ? {
            at,
            to: stateAt(value, at).state,
            minutes: Math.round((fieldsTime(at) - fieldsTime(now)) / MINUTE),
          }
        : undefined,
    lasting: !at && days === 366,
  };
}

function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** The first weekday where the place is, 1 for Monday to 7 for Sunday. */
export function firstWeekday(country: string | undefined): number {
  if (!country) {
    return 1;
  }

  const locale = new Intl.Locale(`und-${country}`) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };

  // Browsers have it as either, or not at all.
  return (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1;
}

/** The first day of the week `now` is in. */
export function weekStart(now: Date, firstDay: number): Date {
  return addDays(now, -((now.getDay() - firstDay + 7) % 7));
}

/** The time `minutes` into the day `date` starts. */
export function atMinute(date: Date, minutes: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    minutes,
  );
}

/** Fills the gaps between a day's open times with closed segments. */
function daySegments(date: Date, spans: OpeningSpan[]): OpeningSegment[] {
  const end = addDays(date, 1);

  const segments: OpeningSegment[] = [];

  let last = 0;

  const closeUntil = (to: number) => {
    if (to > last) {
      segments.push({
        from: last,
        to,
        state: 'closed',
        start: atMinute(date, last),
        end: atMinute(date, to),
      });
    }
  };

  for (const span of spans) {
    const from = span.start <= date ? 0 : minuteOfDay(span.start);

    const to = span.end >= end ? DAY_MINUTES : minuteOfDay(span.end);

    closeUntil(from);

    segments.push({ ...span, from, to });

    last = to;
  }

  closeUntil(DAY_MINUTES);

  return segments;
}

/** The state a day keeps from 0 to 24 h, if it does. */
export function allDayState({
  segments,
}: OpeningDay): OpeningState | undefined {
  return segments.length === 1 ? segments[0]!.state : undefined;
}

/** The parser splits an open time where its comment, a holiday's name, changes. */
function joinOpen(spans: OpeningSpan[]): OpeningSpan[] {
  const joined: OpeningSpan[] = [];

  for (const span of spans) {
    const last = joined.at(-1);

    if (
      last?.state === 'open' &&
      span.state === 'open' &&
      last.end.getTime() === span.start.getTime()
    ) {
      joined[joined.length - 1] = { ...last, end: span.end };
    } else {
      joined.push(span);
    }
  }

  return joined;
}

export function getOpeningDays(
  { value, holidays }: OpeningSchedule,
  /** Any time of the first day. */
  from: Date,
  count: number,
): OpeningDay[] {
  const first = addDays(from, 0);

  // A day more on both sides, for nights reaching over midnight.
  const spans = joinOpen(
    value.getOpenIntervals(addDays(first, -1), addDays(first, count + 1)).map(
      ([start, end, unknown, comment]): OpeningSpan => ({
        start,
        end,
        state: unknown ? unknownState(comment) : 'open',
      }),
    ),
  );

  return Array.from({ length: count }, (_, i) => {
    const date = addDays(first, i);

    const end = addDays(first, i + 1);

    const clip = (span: OpeningSpan): OpeningSpan => ({
      ...span,
      start: new Date(Math.max(span.start.getTime(), date.getTime())),
      end: new Date(Math.min(span.end.getTime(), end.getTime())),
    });

    // A night stays whole; an end over a day away would read as this day's.
    const within = spans
      .filter((span) => span.start < end && span.end > date)
      .map((span) =>
        span.end.getTime() - span.start.getTime() >= DAY_MINUTES * MINUTE
          ? clip(span)
          : span,
      );

    // An open end after a night's closing time belongs to the night.
    const own = within.filter(
      (span) =>
        span.start >= date &&
        !(
          span.state === 'openEnd' &&
          within.some((s) => s.start < date && s.end >= span.start)
        ),
    );

    return {
      date,
      segments: daySegments(date, within),
      // With none of its own, what is left of the night before; an open end
      // has no closing time to tell.
      spans:
        own.length > 0
          ? own
          : within.filter((span) => span.state !== 'openEnd').map(clip),
      holiday: holidays?.getComment(atMinute(date, DAY_MINUTES / 2)),
    };
  });
}
