// Practice #07 — improved suite (24 tests) for the real function used by the page:
// checkAvailability(room, start, end, currentTime) in src/lib/availability.ts (imported by App.tsx).
// Run: npm test   (= vitest run).  IDs T01–T16 come from the reviewed case table, T17–T20 were
// proposed by Bolt after surviving mutants, T21 and AC5-a/b/c were added in my review.
import { describe, it, expect } from 'vitest';
import { checkAvailability } from '@/lib/availability';
import type { Booking, Decision, Room } from '@/types';

const NOW = 540; // 09:00 — fixed "current time" for every test, no Date.now()

// Which rule rejected the request. Only a stable keyword of each real message is pinned:
// the exact wording is not part of AC1–AC6, the rule category is.
const RULE = {
  interval: /earlier than the end time/i, // AC1: 0 <= start < end <= 1440
  notAfterNow: /after the current time/i, // AC1: start must be after the current time
  tooLong: /longer than 120 minutes/i, // AC2
  blocked: /blocked/i, // AC3
  overlap: /overlaps an existing booking/i, // AC4
};

// Fresh room and fresh booking objects for every test (no shared state).
// Default fixture: now = 540, not blocked, one booking 600–660.
function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'test-room',
    name: 'Test Room',
    building: 'Test Wing',
    capacity: 30,
    blocked: false,
    bookings: [{ start: 600, end: 660, bookedBy: 'Existing' }],
    ...overrides,
  };
}

const twoBookings = (): Booking[] => [
  { start: 600, end: 660, bookedBy: 'Existing' },
  { start: 780, end: 840, bookedBy: 'Existing 2' },
];

// Calls the real function and checks AC5 on EVERY call: booking data must stay unchanged.
function decide(room: Room, start: number, end: number): Decision {
  const before = structuredClone(room.bookings);
  const result = checkAvailability(room, start, end, NOW);
  expect(room.bookings).toEqual(before);
  return result;
}

// "Available" must be clear and carry no rejection reasons.
function expectAvailable(result: Decision) {
  expect(result.available).toBe(true);
  expect(result.reasons).toEqual([]);
}

// "Unavailable" must be clear and name the rule that really fired.
function expectUnavailable(result: Decision, rule: RegExp) {
  expect(result.available).toBe(false);
  expect(result.reasons.length).toBeGreaterThan(0);
  expect(result.reasons.some((reason) => rule.test(reason))).toBe(true);
}

function deepFreeze(bookings: Booking[]): Booking[] {
  bookings.forEach((b) => Object.freeze(b));
  return Object.freeze(bookings) as Booking[];
}

describe('checkAvailability', () => {
  describe('AC1 — 0 ≤ start < end ≤ 1440 and start strictly after the current time', () => {
    it('T01 — 660-720 touching after the existing booking -> available', () => {
      expectAvailable(decide(makeRoom(), 660, 720));
    });

    it('T02 — 540-570 starts exactly at the current time -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 540, 570), RULE.notAfterNow);
    });

    it('T17 — 500-570 starts before the current time -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 500, 570), RULE.notAfterNow);
    });

    it('T21 — 541-600 starts one minute after the current time -> available', () => {
      expectAvailable(decide(makeRoom(), 541, 600));
    });

    it('T03 — 720-720 zero duration -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 720, 720), RULE.interval);
    });

    it('T04 — 750-720 reversed interval -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 750, 720), RULE.interval);
    });

    it('T05 — 1380-1441 past the end of the day -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 1380, 1441), RULE.interval);
    });

    it('T15 — 1380-1440 ending exactly at the end of the day -> available', () => {
      expectAvailable(decide(makeRoom(), 1380, 1440));
    });
  });

  describe('AC2 — duration at most 120 minutes', () => {
    it('T06 — 720-840 exactly 120 minutes -> available', () => {
      expectAvailable(decide(makeRoom(), 720, 840));
    });

    it('T07 — 720-841 121 minutes -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 720, 841), RULE.tooLong);
    });

    it('T18 — 1300-1440 140 minutes ending at the end of the day -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 1300, 1440), RULE.tooLong);
    });
  });

  describe('AC3 — blocked room', () => {
    it('T13 — 660-720 (otherwise valid) in a blocked room -> unavailable', () => {
      expectUnavailable(decide(makeRoom({ blocked: true }), 660, 720), RULE.blocked);
    });
  });

  describe('AC4 — overlaps rejected, touching endpoints allowed', () => {
    it('T08 — 570-600 touching before the existing booking -> available', () => {
      expectAvailable(decide(makeRoom(), 570, 600));
    });

    it('T09 — 630-690 partial overlap -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 630, 690), RULE.overlap);
    });

    it('T10 — 570-690 contains the existing booking -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 570, 690), RULE.overlap);
    });

    it('T11 — 615-645 inside the existing booking -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 615, 645), RULE.overlap);
    });

    it('T12 — 600-660 identical to the existing booking -> unavailable', () => {
      expectUnavailable(decide(makeRoom(), 600, 660), RULE.overlap);
    });

    it('T14 — 630-690 with no existing bookings -> available', () => {
      expectAvailable(decide(makeRoom({ bookings: [] }), 630, 690));
    });

    it('T16 — 790-820 overlaps only the second of two bookings -> unavailable', () => {
      expectUnavailable(decide(makeRoom({ bookings: twoBookings() }), 790, 820), RULE.overlap);
    });

    it('T19 — 630-690 overlaps only the first of two bookings -> unavailable', () => {
      expectUnavailable(decide(makeRoom({ bookings: twoBookings() }), 630, 690), RULE.overlap);
    });

    it('T20 — 670-770 fits in the gap between two bookings -> available', () => {
      expectAvailable(decide(makeRoom({ bookings: twoBookings() }), 670, 770));
    });
  });

  describe('AC5 — clear decision, existing booking data preserved', () => {
    it('AC5-a — available decision never writes to frozen booking data', () => {
      const room = makeRoom();
      deepFreeze(room.bookings);
      expect(() => checkAvailability(room, 660, 720, NOW)).not.toThrow();
      expectAvailable(decide(room, 660, 720));
    });

    it('AC5-b — unavailable decision never writes to frozen booking data', () => {
      const room = makeRoom({ bookings: twoBookings() });
      deepFreeze(room.bookings);
      expect(() => checkAvailability(room, 630, 690, NOW)).not.toThrow();
      expectUnavailable(decide(room, 630, 690), RULE.overlap);
    });

    it('AC5-c — repeating the same check gives the same decision on unchanged data', () => {
      const room = makeRoom();
      const results = [1, 2, 3].map(() => decide(room, 660, 720));
      results.forEach((result) => expect(result).toEqual(results[0]));
      expectAvailable(results[0]);
    });
  });

  // Practice #10, risk RK-D: the exported function must fail closed on values that are not whole minutes of the day.
  // Before the guard every comparison with NaN was false, so NaN skipped all rules and returned "available".
  describe('RK-D — non-integer input is rejected (fail closed)', () => {
    const invalidClock = /current time is not a valid/i;

    it('T22 — NaN start -> unavailable (interval rule)', () => {
      expectUnavailable(decide(makeRoom(), NaN, 700), RULE.interval);
    });

    it('T23 — NaN end -> unavailable (interval rule)', () => {
      expectUnavailable(decide(makeRoom(), 700, NaN), RULE.interval);
    });

    it('T24 — fractional minutes 700.5-760 -> unavailable (interval rule)', () => {
      expectUnavailable(decide(makeRoom(), 700.5, 760), RULE.interval);
    });

    it('T25 — NaN current time -> unavailable, the past-time rule is not silently skipped', () => {
      const room = makeRoom();
      const before = structuredClone(room.bookings);
      const result = checkAvailability(room, 100, 160, NaN);
      expect(room.bookings).toEqual(before);
      expect(result.available).toBe(false);
      expect(result.reasons.some((reason) => invalidClock.test(reason))).toBe(true);
    });

    it('T26 — Infinity end stays unavailable (regression guard, already rejected before the guard)', () => {
      expectUnavailable(decide(makeRoom(), 700, Infinity), RULE.interval);
    });
  });
});
