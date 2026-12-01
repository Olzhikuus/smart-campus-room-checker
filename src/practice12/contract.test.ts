// Practice #12 — common contract tests (docs/common_contract.md).
// T1–T7 are driven by the shared file src/practice12/testCases.json; T8 checks that the bookings are unchanged.
// The extra tests below cover the rule order and the exact visible messages of the contract.
// Run: npm test
import { describe, it, expect } from 'vitest';
import rawCases from './testCases.json?raw';
import { BOOKINGS } from './bookings';
import { checkRequest, evaluateRequest } from './availability';
import { validateRequest } from './validation';
import { MESSAGE_TEMPLATES, formatMessage } from './messages';
import { viewForHash } from './route';
import type { CheckResult, ContractBooking, RawRequest } from './types';

type SharedCase = {
  id: string;
  title: string;
  startTime: string;
  durationMinutes: string;
  roomBlocked: boolean;
  expect: { status: CheckResult['status']; reasonCode: CheckResult['reasonCode'] };
};
type SharedFile = { currentTime: string; bookings: ContractBooking[]; cases: SharedCase[]; T8: string };

const shared = JSON.parse(rawCases) as SharedFile;
// Snapshot taken before any check runs (deep copy, so later mutation of BOOKINGS would show up as a difference).
const bookingsBefore: ContractBooking[] = JSON.parse(JSON.stringify(BOOKINGS));

function raw(overrides: Partial<RawRequest> = {}): RawRequest {
  return { startTime: '10:30', durationMinutes: '60', roomBlocked: false, currentTime: '08:00', ...overrides };
}

describe('shared test file', () => {
  it('has the seven cases T1–T7 and the current time 08:00', () => {
    expect(shared.cases.map((c) => c.id)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']);
    expect(shared.currentTime).toBe('08:00');
  });

  it('lists the same two fictional bookings as the app', () => {
    expect(BOOKINGS).toEqual(shared.bookings);
  });
});

describe('T1–T7 from testCases.json', () => {
  for (const c of shared.cases) {
    it(`${c.id} — ${c.title} → ${c.expect.status} / ${c.expect.reasonCode}`, () => {
      const result = checkRequest(
        {
          startTime: c.startTime,
          durationMinutes: c.durationMinutes,
          roomBlocked: c.roomBlocked,
          currentTime: shared.currentTime,
        },
        BOOKINGS
      );
      expect(result.status).toBe(c.expect.status);
      expect(result.reasonCode).toBe(c.expect.reasonCode);
      expect(result.available).toBe(c.expect.status === 'AVAILABLE');
    });
  }

  it('T1/T2/T3/T4/T6/T7 show the exact contract messages', () => {
    const msg = (c: SharedCase) =>
      checkRequest({ ...c, currentTime: shared.currentTime }, BOOKINGS).message;
    const byId = Object.fromEntries(shared.cases.map((c) => [c.id, c]));
    expect(msg(byId.T1)).toBe('Available: Room 204 is free from 10:30 to 11:30.');
    expect(msg(byId.T2)).toBe('Unavailable: 09:30–10:30 overlaps an existing booking (09:00–10:00).');
    expect(msg(byId.T3)).toBe('Unavailable: Room 204 is blocked for maintenance.');
    expect(msg(byId.T4)).toBe('Invalid input: duration must be a whole number from 1 to 120 minutes.');
    // Issue #1 (Practice #13): T5 = 121 minutes now gets the specific message; status/reason code unchanged.
    expect(msg(byId.T5)).toBe('Invalid input: 121 minutes is longer than the 120-minute maximum. Choose 120 minutes or less.');
    expect(msg(byId.T6)).toBe('Invalid input: the start time must be later than the current time (08:00).');
    expect(msg(byId.T7)).toBe('Available: Room 204 is free from 10:00 to 11:00.');
  });
});

describe('rule order (first match wins)', () => {
  it('1 — an invalid current time wins over every other problem', () => {
    for (const currentTime of ['', '8:00', '24:00', '08:60', 'abc', '08:00:00']) {
      const r = checkRequest(raw({ currentTime, startTime: 'x', durationMinutes: '0', roomBlocked: true }));
      expect(r, currentTime).toMatchObject({ status: 'INVALID_INPUT', reasonCode: 'INVALID_CURRENT_TIME' });
      expect(r.message).toBe('Invalid input: the current time must be in HH:MM format.');
    }
  });

  it('2 — an empty or malformed start time comes before the duration check', () => {
    for (const startTime of ['', '   ', '9:30', '24:00', '10:5', '10-30', '10:30am']) {
      const r = checkRequest(raw({ startTime, durationMinutes: '0' }));
      expect(r, JSON.stringify(startTime)).toMatchObject({ status: 'INVALID_INPUT', reasonCode: 'INVALID_START_TIME' });
      expect(r.message).toBe('Invalid input: enter a start time in HH:MM format (00:00–23:59).');
    }
  });

  it('3 — duration must be a whole number 1…120 (empty, fraction, negative, text are invalid)', () => {
    for (const durationMinutes of ['', '0', '-5', '1.5', '121', 'abc', '1e2', '+60']) {
      expect(checkRequest(raw({ durationMinutes })).reasonCode, durationMinutes).toBe('INVALID_DURATION');
    }
    expect(checkRequest(raw({ durationMinutes: '1' })).reasonCode).toBe('OK');
    expect(checkRequest(raw({ durationMinutes: '120' })).reasonCode).toBe('OK');
  });

  it('3 before 4 — an invalid duration is reported even when the start is in the past', () => {
    expect(checkRequest(raw({ startTime: '07:00', durationMinutes: '0' })).reasonCode).toBe('INVALID_DURATION');
  });

  it('4 — start equal to the current time is not in the future; one minute later is', () => {
    expect(checkRequest(raw({ startTime: '08:00' })).reasonCode).toBe('START_NOT_IN_FUTURE');
    expect(checkRequest(raw({ startTime: '08:01', durationMinutes: '30' })).reasonCode).toBe('OK');
    expect(checkRequest(raw({ startTime: '15:00', currentTime: '16:00' })).message).toBe(
      'Invalid input: the start time must be later than the current time (16:00).'
    );
  });

  it('5 — the booking must end by 24:00 (ending exactly at 24:00 is allowed)', () => {
    const late = checkRequest(raw({ startTime: '23:30', durationMinutes: '31' }));
    expect(late).toMatchObject({ status: 'INVALID_INPUT', reasonCode: 'ENDS_AFTER_MIDNIGHT' });
    expect(late.message).toBe('Invalid input: the booking must end by 24:00.');
    expect(checkRequest(raw({ startTime: '23:00', durationMinutes: '60' })).message).toBe(
      'Available: Room 204 is free from 23:00 to 24:00.'
    );
  });

  it('5 before 6 — ending after midnight is reported even for a blocked room', () => {
    expect(checkRequest(raw({ startTime: '23:30', durationMinutes: '60', roomBlocked: true })).reasonCode).toBe(
      'ENDS_AFTER_MIDNIGHT'
    );
  });

  it('6 before 7 — a blocked room wins over an overlap', () => {
    expect(checkRequest(raw({ startTime: '09:30', roomBlocked: true })).reasonCode).toBe('ROOM_BLOCKED');
  });

  it('7 — touching B2 at either end is allowed; one minute inside is an overlap', () => {
    expect(checkRequest(raw({ startTime: '12:00', durationMinutes: '60' })).reasonCode).toBe('OK');
    expect(checkRequest(raw({ startTime: '14:30', durationMinutes: '30' })).reasonCode).toBe('OK');
    expect(checkRequest(raw({ startTime: '12:00', durationMinutes: '61' })).message).toBe(
      'Unavailable: 12:00–13:01 overlaps an existing booking (13:00–14:30).'
    );
    expect(checkRequest(raw({ startTime: '14:29', durationMinutes: '30' })).reasonCode).toBe('OVERLAP');
  });

  it('7 — the message names the first overlapping booking in list order', () => {
    const bothBookings: ContractBooking[] = [
      { id: 'X1', start: '09:00', end: '10:00', label: 'Fictional A' },
      { id: 'X2', start: '10:00', end: '11:00', label: 'Fictional B' },
    ];
    expect(checkRequest(raw({ startTime: '09:30', durationMinutes: '60' }), bothBookings).message).toBe(
      'Unavailable: 09:30–10:30 overlaps an existing booking (09:00–10:00).'
    );
    expect(checkRequest(raw({ startTime: '09:30', durationMinutes: '60' }), [...bothBookings].reverse()).message).toBe(
      'Unavailable: 09:30–10:30 overlaps an existing booking (10:00–11:00).'
    );
  });

  it('surrounding whitespace in the form fields is ignored', () => {
    expect(checkRequest(raw({ startTime: ' 10:30 ', durationMinutes: ' 60 ', currentTime: ' 08:00 ' })).reasonCode).toBe(
      'OK'
    );
  });
});

describe('separation of validation and availability', () => {
  it('validation is pure: same input, same parsed request; no bookings involved', () => {
    const a = validateRequest(raw());
    const b = validateRequest(raw());
    expect(a).toEqual(b);
    expect(a).toEqual({
      ok: true,
      request: { start: 630, end: 690, durationMinutes: 60, currentTime: 480, roomBlocked: false },
    });
  });

  it('the availability step refuses a request that skipped validation (fails closed, no silent AVAILABLE)', () => {
    expect(() =>
      evaluateRequest({ start: 420, end: 450, durationMinutes: 30, currentTime: 480, roomBlocked: false }, BOOKINGS)
    ).toThrow(/unexpected rule result/i);
  });

  it('every reason code has a message template copied from the contract', () => {
    expect(Object.keys(MESSAGE_TEMPLATES).sort()).toEqual(
      [
        'OK',
        'ROOM_BLOCKED',
        'OVERLAP',
        'INVALID_CURRENT_TIME',
        'INVALID_START_TIME',
        'INVALID_DURATION',
        'START_NOT_IN_FUTURE',
        'ENDS_AFTER_MIDNIGHT',
        'INTERNAL_ERROR', // added to the contract in Assignment #06 (FIX-B, fail closed)
      ].sort()
    );
    expect(() => formatMessage('OK', { start: '10:00' })).toThrow(/end/);
  });
});

describe('T8 — bookings unchanged after T1–T7 and all other checks (AC5)', () => {
  it('runs T1–T7 again, then the bookings are deep-equal to the snapshot and the shared file', () => {
    for (const c of shared.cases) {
      checkRequest({ ...c, currentTime: shared.currentTime }, BOOKINGS);
    }
    expect(BOOKINGS).toHaveLength(2);
    expect(BOOKINGS).toEqual(bookingsBefore);
    expect(BOOKINGS).toEqual(shared.bookings);
    expect(BOOKINGS.map((b) => `${b.id} ${b.start}–${b.end}`)).toEqual(['B1 09:00–10:00', 'B2 13:00–14:30']);
  });

  it('the bookings list cannot be modified at run time (frozen)', () => {
    expect(Object.isFrozen(BOOKINGS)).toBe(true);
    for (const b of BOOKINGS) expect(Object.isFrozen(b)).toBe(true);
  });
});

describe('entry routing', () => {
  it('shows Practice #12 by default and the Practice #11 app only at #v11', () => {
    expect(viewForHash('')).toBe('p12');
    expect(viewForHash('#')).toBe('p12');
    expect(viewForHash('#v12')).toBe('p12');
    expect(viewForHash('#v11')).toBe('v11');
    expect(viewForHash('#V11')).toBe('p12');
  });
});
