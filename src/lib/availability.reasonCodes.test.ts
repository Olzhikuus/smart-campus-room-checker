// Practice #11 — the checker now also returns machine-readable reasonCodes (one per reason, same order).
// The existing suite (availability.test.ts) is unchanged; these tests pin only the new, additive field.
import { describe, it, expect } from 'vitest';
import { checkAvailability } from '@/lib/availability';
import type { Room } from '@/types';

const NOW = 540;

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'test-room',
    name: 'Test Room',
    building: 'Test Wing',
    capacity: 30,
    blocked: false,
    bookings: [
      { start: 600, end: 660, bookedBy: 'Existing' },
      { start: 780, end: 840, bookedBy: 'Existing 2' },
    ],
    ...overrides,
  };
}

describe('checkAvailability — reasonCodes (Practice #11)', () => {
  it('RC1 — available decision has no codes', () => {
    const d = checkAvailability(makeRoom(), 660, 720, NOW);
    expect(d.available).toBe(true);
    expect(d.reasonCodes).toEqual([]);
  });

  it.each([
    ['INVALID_INTERVAL', makeRoom(), 750, 720, NOW],
    ['NOT_AFTER_NOW', makeRoom(), 500, 560, NOW],
    ['INVALID_CURRENT_TIME', makeRoom(), 100, 160, NaN],
    ['TOO_LONG', makeRoom({ bookings: [] }), 900, 1100, NOW],
    ['ROOM_BLOCKED', makeRoom({ blocked: true, bookings: [] }), 900, 960, NOW],
    ['OVERLAP', makeRoom(), 630, 690, NOW],
  ] as const)('RC2 — %s is reported for the matching rule', (code, room, start, end, now) => {
    const d = checkAvailability(room, start, end, now);
    expect(d.available).toBe(false);
    expect(d.reasonCodes).toContain(code);
  });

  it('RC3 — one code per reason, in the same order (two overlaps -> two OVERLAP codes)', () => {
    const d = checkAvailability(makeRoom({ blocked: true }), 630, 800, NOW);
    expect(d.reasonCodes).toEqual(['TOO_LONG', 'ROOM_BLOCKED', 'OVERLAP', 'OVERLAP']);
    expect(d.reasonCodes).toHaveLength(d.reasons.length);
  });
});
