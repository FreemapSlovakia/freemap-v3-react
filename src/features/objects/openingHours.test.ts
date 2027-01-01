import { describe, expect, it } from 'vitest';
import {
  allDayState,
  firstWeekday,
  getOpeningDays,
  getOpeningStatus,
  type OpeningPlace,
  parseOpeningHours,
  weekStart,
} from './openingHours.js';

const TUESDAY = new Date(2026, 11, 29, 19, 0);

const KOSICE: OpeningPlace = {
  lat: 48.72,
  lon: 21.26,
  country: 'sk',
  // CET against whatever zone the tests run in.
  offsetMinutes: 60 + TUESDAY.getTimezoneOffset(),
};

const schedule = (value: string, now = TUESDAY, place = KOSICE) =>
  parseOpeningHours(value, place, now)!;

const status = (value: string, now = TUESDAY, place = KOSICE) =>
  getOpeningStatus(schedule(value, now, place), now);

describe('getOpeningStatus', () => {
  it('counts down to closing and to opening', () => {
    expect(status('Mo-Sa 07:00-20:00; Su 08:00-20:00')).toMatchObject({
      state: 'open',
      next: { at: new Date(2026, 11, 29, 20), to: 'closed', minutes: 60 },
    });

    expect(status('Mo-Fr 08:00-16:00')).toMatchObject({
      state: 'closed',
      next: { at: new Date(2026, 11, 30, 8), to: 'open' },
    });
  });

  it('has no next change where there is none', () => {
    expect(status('24/7')).toMatchObject({ state: 'open', next: undefined });

    expect(status('off')).toMatchObject({ state: 'closed', next: undefined });
  });

  it('tells a condition from an open end', () => {
    expect(status('"by appointment"')).toMatchObject({
      state: 'unknown',
      comment: 'by appointment',
    });

    expect(status('Mo-Fr 10:00+')).toMatchObject({
      state: 'openEnd',
      comment: undefined,
    });
  });

  it.each([
    ['Mo-Fr 08:00-12:00+', 13],
    ['Mo-Su 17:00-22:00+', 23],
    ['Mo-Fr 08:00-12:00,13:00-16:00+', 17],
  ])('stays open-ended past the closing time of %s', (value, hour) => {
    expect(status(value, new Date(2026, 11, 29, hour))).toMatchObject({
      state: 'openEnd',
      comment: undefined,
    });
  });

  it('closes on the holidays of the country', () => {
    const newYear = new Date(2027, 0, 1, 10);

    expect(status('Mo-Fr 08:00-16:00; PH off', newYear).state).toBe('closed');
  });

  it.each([undefined, 'xk'])('reads PH rules without a calendar', (country) => {
    const place = { ...KOSICE, country };

    const now = new Date(2026, 11, 29, 10);

    expect(status('Mo-Fr 08:00-16:00; PH off', now, place).state).toBe('open');

    expect(status('Mo-Su,PH 08:00-16:00', now, place).state).toBe('open');

    expect(schedule('PH off; Mo 10:00-12:00', now, place).holidays).toBe(
      undefined,
    );
  });

  it('puts sunset on the clock of the place', () => {
    const minutes = (ahead: number) =>
      status('00:00-sunset', new Date(2026, 11, 29, 1), {
        ...KOSICE,
        offsetMinutes: KOSICE.offsetMinutes + ahead,
      }).next!.minutes;

    expect(Math.abs(minutes(120) - minutes(0) - 120)).toBeLessThan(3);
  });
});

describe('without a holiday calendar', () => {
  const nowhere = { ...KOSICE, country: undefined };

  const now = new Date(2026, 11, 29, 10);

  const sunday = (value: string) =>
    getOpeningDays(schedule(value, now, nowhere), now, 7)[5]!.spans.length;

  it('keeps the other days of a rule', () => {
    expect(sunday('Mo-Sa 08:00-20:00; PH,Su 10:00-14:00')).toBe(1);

    expect(sunday('Mo-Sa 08:00-20:00; Su,PH 10:00-14:00')).toBe(1);

    expect(sunday('Mo-Sa 08:00-20:00, PH 10:00-14:00')).toBe(0);
  });

  it.each([
    'Mo-Fr 08:00-12:00, SH,PH off',
    'Mo-Fr sunrise-sunset, PH off',
    'Mo-Fr 08:00-16:00 open, PH off',
    'Mo-Fr 8-16, PH off',
    'Mo-Fr 08:00-12:00,13:00-16:00; PH 09:00-10:00,11:00-12:00',
  ])('drops a holiday rule from %s', (value) => {
    expect(status(value, now, nowhere).state).toBe('open');
  });

  it('keeps a date listed with holidays closed', () => {
    const christmas = new Date(2026, 11, 25, 10);

    const value = 'Mo-Fr 08:00-16:00; Dec 25-26,PH off';

    expect(status(value, christmas, nowhere).state).toBe('closed');
  });

  it('keeps comments and fallbacks', () => {
    expect(
      status('Mo-Fr 08:00-16:00 "ring; PH bell"', now, nowhere).comment,
    ).toBe('ring; PH bell');

    expect(status('PH off || Mo-Fr 08:00-16:00', now, nowhere).state).toBe(
      'open',
    );
  });
});

it('keeps public holidays where only school ones are unknown', () => {
  const newYear = new Date(2027, 0, 1, 10);

  const value = 'Mo-Fr 08:00-16:00; PH off; SH 10:00-12:00';

  expect(status(value, newYear).state).toBe('closed');

  expect(schedule(value, newYear)).toMatchObject({
    coversHolidays: true,
    ignoresSchoolHolidays: true,
  });
});

it('survives school holidays not known a year ahead', () => {
  const now = new Date(2027, 8, 29, 12);

  const result = status('Jul-Aug 08:00-16:00; SH off', now, {
    ...KOSICE,
    country: 'cz',
  });

  expect(result).toMatchObject({ state: 'closed', lasting: false });
});

it('tells what an open place changes to', () => {
  expect(
    status('Tu 08:00-11:00+', new Date(2026, 11, 29, 10)).next,
  ).toMatchObject({ to: 'openEnd', minutes: 60 });
});

it('rejects what is not opening hours', () => {
  expect(parseOpeningHours('rubbish', KOSICE, TUESDAY)).toBe(null);
});

it('starts the week as the country does', () => {
  expect(weekStart(TUESDAY, firstWeekday('sk'))).toEqual(
    new Date(2026, 11, 28),
  );

  expect(weekStart(TUESDAY, firstWeekday('us'))).toEqual(
    new Date(2026, 11, 27),
  );

  // On the last day and on the first one.
  expect(weekStart(new Date(2027, 0, 3, 12), 1)).toEqual(
    new Date(2026, 11, 28),
  );

  expect(weekStart(new Date(2027, 0, 3, 12), 7)).toEqual(new Date(2027, 0, 3));
});

describe('getOpeningDays', () => {
  it('fills a day, breaks included', () => {
    const [day] = getOpeningDays(
      schedule('Mo-Fr 08:00-12:00,13:00-17:00'),
      TUESDAY,
      7,
    );

    expect(day!.segments.map((s) => [s.from, s.to, s.state])).toEqual([
      [0, 480, 'closed'],
      [480, 720, 'open'],
      [720, 780, 'closed'],
      [780, 1020, 'open'],
      [1020, 1440, 'closed'],
    ]);
  });

  it('knows a time without a closing one', () => {
    const [day] = getOpeningDays(schedule('Mo-Fr 10:00+'), TUESDAY, 7);

    expect(day!.segments.at(-1)).toMatchObject({ from: 600, state: 'openEnd' });
  });

  it('writes a night on its first day and draws it on both', () => {
    const days = getOpeningDays(schedule('Tu 20:00-03:00'), TUESDAY, 7);

    expect(
      days
        .slice(0, 2)
        .map((d) => [d.segments.map((s) => s.state), d.spans.length]),
    ).toEqual([
      [['closed', 'open'], 1],
      [['open', 'closed'], 1],
    ]);

    // Whole on the second day too.
    expect(days[1]!.segments[0]!.start).toEqual(new Date(2026, 11, 29, 20));

    expect(days[0]!.spans[0]!.end).toEqual(new Date(2026, 11, 30, 3));
  });

  it('splits what is open for over a day', () => {
    const days = getOpeningDays(
      schedule('Fr 08:00-24:00; Sa 00:00-20:00'),
      TUESDAY,
      7,
    );

    const saturday = new Date(2027, 0, 2);

    expect(days[3]!.spans).toMatchObject([
      { start: new Date(2027, 0, 1, 8), end: saturday },
    ]);

    expect(days[4]!.spans).toMatchObject([
      { start: saturday, end: new Date(2027, 0, 2, 20) },
    ]);
  });

  it('keeps an open end after a closing time with its night', () => {
    const days = getOpeningDays(
      schedule('Mo-Fr 18:00-02:00+'),
      new Date(2026, 11, 28),
      7,
    );

    expect(days.map((d) => d.spans.length)).toEqual([1, 1, 1, 1, 1, 1, 0]);

    expect(days[5]!.spans[0]!.end).toEqual(new Date(2027, 0, 2, 2));
  });

  it('has no hours of its own after an open-ended night', () => {
    const days = getOpeningDays(schedule('Tu 22:00+'), TUESDAY, 7);

    expect(days[1]!.spans).toEqual([]);
  });

  it('clips a long opening in the bar too', () => {
    const [day] = getOpeningDays(
      schedule('Tu 08:00-24:00; We 00:00-14:00'),
      TUESDAY,
      7,
    );

    expect(day!.segments.at(-1)).toMatchObject({
      start: new Date(2026, 11, 29, 8),
      end: new Date(2026, 11, 30),
    });
  });

  it('knows days open all day', () => {
    expect(
      getOpeningDays(schedule('24/7'), TUESDAY, 7).every(
        (d) => allDayState(d) === 'open',
      ),
    ).toBe(true);
  });

  it('joins open times split by a holiday', () => {
    const [friday, saturday] = getOpeningDays(
      schedule(
        'Mo-Fr 10:30-24:00, Sa 00:00-01:00, Sa 11:00-24:00, PH 11:00-24:00',
      ),
      new Date(2027, 0, 1),
      2,
    );

    expect(friday!.spans).toEqual([
      {
        start: new Date(2027, 0, 1, 10, 30),
        end: new Date(2027, 0, 2, 1),
        state: 'open',
      },
    ]);

    expect(saturday!.spans).toEqual([
      {
        start: new Date(2027, 0, 2, 11),
        end: new Date(2027, 0, 3),
        state: 'open',
      },
    ]);
  });

  it('names holidays', () => {
    const days = getOpeningDays(schedule('Mo-Fr 08:00-16:00'), TUESDAY, 7);

    expect(days.map((d) => Boolean(d.holiday))).toEqual([
      false,
      false,
      false,
      true,
      false,
      false,
      false,
    ]);
  });
});
