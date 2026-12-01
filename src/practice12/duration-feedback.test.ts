// Practice #13 — Issue #2: regression tests for the 121-minute feedback (Issue #1). Written before the fix.
import { describe, it, expect } from 'vitest';
import { checkRequest, safeCheck } from './availability';
import { BOOKINGS } from './bookings';
import type { RawRequest } from './types';

const raw = (o: Partial<RawRequest> = {}): RawRequest => ({ startTime: '10:30', durationMinutes: '60', roomBlocked: false, currentTime: '08:00', ...o });
const GENERIC = 'Invalid input: duration must be a whole number from 1 to 120 minutes.';

describe('Issue #1 / #2 — specific feedback for a duration above 120 minutes', () => {
  it('AC-2.1 — 121 minutes: same status and reason code, specific message', () => {
    expect(checkRequest(raw({ durationMinutes: '121' }), BOOKINGS)).toEqual({
      status: 'INVALID_INPUT',
      available: false,
      reasonCode: 'INVALID_DURATION',
      message: 'Invalid input: 121 minutes is longer than the 120-minute maximum. Choose 120 minutes or less.',
    });
  });
  it('AC-1.1 — the message names the requested minutes (180)', () => {
    expect(checkRequest(raw({ durationMinutes: '180' }), BOOKINGS).message).toBe(
      'Invalid input: 180 minutes is longer than the 120-minute maximum. Choose 120 minutes or less.'
    );
  });
  it('AC-2.2 — 0 keeps the generic message', () => {
    expect(checkRequest(raw({ durationMinutes: '0' }), BOOKINGS)).toMatchObject({ reasonCode: 'INVALID_DURATION', message: GENERIC });
  });
  it('AC-1.3 — empty and non-numeric input keep the generic message', () => {
    for (const d of ['', 'abc', '60.5', '-5']) expect(checkRequest(raw({ durationMinutes: d }), BOOKINGS).message, d).toBe(GENERIC);
  });
  it('AC-2.2 — 120 is still accepted (10:30–12:30 is free)', () => {
    expect(checkRequest(raw({ durationMinutes: '120' }), BOOKINGS)).toMatchObject({ status: 'AVAILABLE', reasonCode: 'OK' });
  });
});

describe('Issue #2 — AC-2.3 booking decisions and data unchanged', () => {
  const snapshot = JSON.stringify(BOOKINGS);
  it('overlap 09:30+60 is still UNAVAILABLE / OVERLAP', () => {
    expect(checkRequest(raw({ startTime: '09:30' }), BOOKINGS).reasonCode).toBe('OVERLAP');
  });
  it('blocked room is still UNAVAILABLE / ROOM_BLOCKED', () => {
    expect(checkRequest(raw({ roomBlocked: true }), BOOKINGS).reasonCode).toBe('ROOM_BLOCKED');
  });
  it('adjacent 10:00+60 is still AVAILABLE', () => {
    expect(checkRequest(raw({ startTime: '10:00' }), BOOKINGS).reasonCode).toBe('OK');
  });
  it('the UI entry point safeCheck gives the same 121 message', () => {
    expect(safeCheck(raw({ durationMinutes: '121' }), BOOKINGS).message).toMatch(/^Invalid input: 121 minutes is longer/);
  });
  it('bookings are unchanged after all checks', () => {
    for (const d of ['0', '120', '121', '180']) checkRequest(raw({ durationMinutes: d }), BOOKINGS);
    expect(JSON.stringify(BOOKINGS)).toBe(snapshot);
  });
});
