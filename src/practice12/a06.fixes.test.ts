// Assignment #06 — tests for the fixes chosen from the agentic code review (written BEFORE the fixes).
import { describe, it, expect } from 'vitest';
import appSource from './Practice12App.tsx?raw';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as availability from "./availability";
import { BOOKINGS } from "./bookings";
import Practice12App from './Practice12App';
import type { ContractBooking, RawRequest } from './types';

const raw = (o: Partial<RawRequest> = {}): RawRequest => ({ startTime: '13:30', durationMinutes: '30', roomBlocked: false, currentTime: '08:00', ...o });
const inverted: ContractBooking[] = [{ id: 'X', start: '14:00', end: '13:00', label: 'inverted' }];
const startAtMidnight: ContractBooking[] = [{ id: 'Y', start: '24:00', end: '24:00', label: 'bad start' }];
const malformed: ContractBooking[] = [{ id: 'Z', start: '9:00', end: '10:00', label: 'one-digit hour' }];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const safeCheck = (availability as any).safeCheck as ((r: RawRequest, b: readonly ContractBooking[]) => unknown) | undefined;

describe('FIX-A (review F3) — invalid booking data must fail closed, never AVAILABLE', () => {
  it('A1 — a booking with start after end is rejected instead of reported as free', () => {
    expect(() => availability.checkRequest(raw(), inverted)).toThrow(/booking/i);
  });
  it('A2 — a booking may not START at 24:00', () => {
    expect(() => availability.checkRequest(raw(), startAtMidnight)).toThrow(/booking/i);
  });
});

describe('FIX-B (review F2) — an internal failure gives visible feedback instead of a silent exception', () => {
  it('B1 — safeCheck exists and turns an internal error into UNAVAILABLE / INTERNAL_ERROR', () => {
    expect(typeof safeCheck).toBe('function');
    expect(safeCheck!(raw(), malformed)).toEqual({
      status: 'UNAVAILABLE',
      available: false,
      reasonCode: 'INTERNAL_ERROR',
      message: 'Unavailable: the check could not be completed (internal error). No booking was changed.',
    });
  });
  it('B2 — safeCheck returns the normal result when nothing fails (T1)', () => {
    expect(safeCheck!(raw({ startTime: '10:30', durationMinutes: '60' }), BOOKINGS)).toMatchObject({ reasonCode: 'OK' });
  });
  it('B3 — the form handler uses safeCheck (not the throwing checkRequest)', () => {
    expect(appSource).toMatch(/safeCheck\(/);
    expect(appSource).not.toMatch(/\bcheckRequest\(/);
  });
});

describe('FIX-C (review F1) — HH:MM fields must not open a digits-only keypad (no ":" key)', () => {
  it('C1 — start time and current time inputs are not inputmode="numeric"', () => {
    const html = renderToStaticMarkup(createElement(Practice12App));
    for (const id of ['p12-start', 'p12-current']) {
      const tag = html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0] ?? '';
      expect(tag, id).not.toBe('');
      expect(tag, id).not.toMatch(/inputmode="numeric"/i);
    }
  });
});
