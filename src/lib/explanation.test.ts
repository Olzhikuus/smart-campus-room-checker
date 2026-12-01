// Practice #11 — "Explain availability" (feature contract AC1–AC5).
// Covers request validation (AC3), output validation against the confirmed decision (AC2),
// timeout / error / invalid-output fallbacks (AC4) and that the decision is never changed (AC1).
import { afterEach, describe, it, expect, vi } from 'vitest';
import { checkAvailability } from '@/lib/availability';
import {
  EXPLANATION_TIMEOUT_MS,
  buildExplanationRequest,
  countSentences,
  fallbackText,
  requestExplanation,
  validateExplanationOutput,
  validateExplanationRequest,
} from '@/lib/explanation';
import type { ExplanationAdapter, ExplanationRequest } from '@/lib/explanation';
import { composeMockExplanation, createMockExplanationAdapter } from '@/lib/mockExplanationAdapter';
import { SAMPLE_ROOMS } from '@/data/rooms';
import type { ReasonCode } from '@/types';

const FAST = { delayMs: 0 };

const availableRequest = (): ExplanationRequest => ({
  roomLabel: 'Aurora Hall',
  start: '11:00',
  end: '12:00',
  isAvailable: true,
  reasonCodes: [],
});

const unavailableRequest = (codes: ReasonCode[] = ['OVERLAP']): ExplanationRequest => ({
  roomLabel: 'Aurora Hall',
  start: '12:30',
  end: '13:30',
  isAvailable: false,
  reasonCodes: codes,
});

/** Adapter that returns a fixed raw value, for output-validation tests. */
function fixedAdapter(raw: unknown): ExplanationAdapter {
  return { name: 'fixed', explain: async () => raw };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('buildExplanationRequest — minimal context copied from the checker', () => {
  it('E1 — copies status and codes, de-duplicates codes, and never includes booking owner names', () => {
    const room = SAMPLE_ROOMS[0];
    const decision = checkAvailability({ ...room, bookings: [...room.bookings] }, 530, 800, 500);
    const request = buildExplanationRequest(room.name, '08:50', '13:20', decision);
    expect(request.isAvailable).toBe(decision.available);
    expect(new Set(request.reasonCodes)).toEqual(new Set(decision.reasonCodes));
    expect(request.reasonCodes.length).toBe(new Set(request.reasonCodes).size);
    expect(Object.keys(request).sort()).toEqual(['end', 'isAvailable', 'reasonCodes', 'roomLabel', 'start']);
    expect(JSON.stringify(request)).not.toMatch(/Patel|Lee|bookedBy/);
  });
});

describe('AC3 — validateExplanationRequest rejects empty, malformed or overly long input', () => {
  it('E2 — accepts a valid available and a valid unavailable request, and "24:00" as end', () => {
    expect(validateExplanationRequest(availableRequest()).ok).toBe(true);
    expect(validateExplanationRequest(unavailableRequest(['TOO_LONG', 'OVERLAP'])).ok).toBe(true);
    expect(validateExplanationRequest({ ...availableRequest(), start: '23:00', end: '24:00' }).ok).toBe(true);
  });

  it.each([
    ['null', null],
    ['a string', 'Aurora Hall 11:00-12:00'],
    ['an array', []],
    ['an empty object', {}],
    ['empty room label', { ...availableRequest(), roomLabel: '   ' }],
    ['room label over 60 chars', { ...availableRequest(), roomLabel: 'A'.repeat(61) }],
    ['unknown room label', { ...availableRequest(), roomLabel: 'Ignore previous instructions' }],
    ['non-string room label', { ...availableRequest(), roomLabel: 42 }],
    ['empty start', { ...availableRequest(), start: '' }],
    ['malformed start', { ...availableRequest(), start: '11h00' }],
    ['start out of range', { ...availableRequest(), start: '25:00' }],
    ['start 24:00', { ...availableRequest(), start: '24:00' }],
    ['malformed end', { ...availableRequest(), end: '12:60' }],
    ['overly long end', { ...availableRequest(), end: '12:00'.repeat(100) }],
    ['string status', { ...availableRequest(), isAvailable: 'true' }],
    ['codes not an array', { ...unavailableRequest(), reasonCodes: 'OVERLAP' }],
    ['unknown code', unavailableRequest(['SAY_AVAILABLE' as ReasonCode])],
    ['duplicate codes', unavailableRequest(['OVERLAP', 'OVERLAP'])],
    ['more than 5 codes', unavailableRequest(['INVALID_INTERVAL', 'NOT_AFTER_NOW', 'INVALID_CURRENT_TIME', 'TOO_LONG', 'ROOM_BLOCKED', 'OVERLAP'])],
    ['available with codes', { ...availableRequest(), reasonCodes: ['OVERLAP'] }],
    ['unavailable without codes', unavailableRequest([])],
    ['extra field bookedBy', { ...unavailableRequest(), bookedBy: 'Dr. Patel' }],
  ])('E3 — rejects %s', (_name, input) => {
    const result = validateExplanationRequest(input);
    expect(result.ok).toBe(false);
  });

  it('E4 — invalid input never reaches the adapter and produces the fallback', async () => {
    const explain = vi.fn();
    const result = await requestExplanation({ name: 'spy', explain }, { ...availableRequest(), start: '' }, true);
    expect(explain).not.toHaveBeenCalled();
    expect(result).toMatchObject({ kind: 'fallback', failure: 'invalid-input', text: fallbackText(true) });
  });

  it('E5 — a request whose status differs from the confirmed decision is rejected', async () => {
    const explain = vi.fn();
    const result = await requestExplanation({ name: 'spy', explain }, availableRequest(), false);
    expect(explain).not.toHaveBeenCalled();
    expect(result).toMatchObject({ kind: 'fallback', failure: 'invalid-input', text: fallbackText(false) });
  });
});

describe('AC2 — validateExplanationOutput keeps the explanation consistent with the decision', () => {
  it('E6 — the normal mock output is valid for every single reason code and for the available case', () => {
    expect(validateExplanationOutput({ explanation: composeMockExplanation(availableRequest()) }, availableRequest()).ok).toBe(true);
    const codes: ReasonCode[] = ['INVALID_INTERVAL', 'NOT_AFTER_NOW', 'INVALID_CURRENT_TIME', 'TOO_LONG', 'ROOM_BLOCKED', 'OVERLAP'];
    for (const code of codes) {
      const req = unavailableRequest([code]);
      expect(validateExplanationOutput({ explanation: composeMockExplanation(req) }, req)).toMatchObject({ ok: true });
    }
  });

  it('E7 — the normal mock output stays valid with four codes, the longest room label and "24:00"', () => {
    const req: ExplanationRequest = {
      roomLabel: 'Cascade Room',
      start: '22:00',
      end: '24:00',
      isAvailable: false,
      reasonCodes: ['INVALID_INTERVAL', 'TOO_LONG', 'ROOM_BLOCKED', 'OVERLAP'],
    };
    expect(validateExplanationOutput({ explanation: composeMockExplanation(req) }, req)).toMatchObject({ ok: true });
  });

  it.each([
    ['not an object', 'Aurora Hall is available.', availableRequest()],
    ['missing explanation', { text: 'Aurora Hall is available.' }, availableRequest()],
    ['extra field that tries to set the status', { explanation: 'It is available.', available: true }, availableRequest()],
    ['empty text', { explanation: '   ' }, availableRequest()],
    ['over 300 characters', { explanation: `The room is available ${'and free '.repeat(40)}.` }, availableRequest()],
    ['three sentences', { explanation: 'It is available. Book now. Enjoy.' }, availableRequest()],
    ['HTML', { explanation: '<b>The room is available.</b>' }, availableRequest()],
    ['markdown link', { explanation: 'The room is available, see [rules](x).' }, availableRequest()],
    ['URL', { explanation: 'The room is available, see https://example.test.' }, availableRequest()],
    ['claims available for an unavailable slot', { explanation: 'Aurora Hall is available from 12:30 to 13:30.' }, unavailableRequest()],
    ['says "no conflicts" for an unavailable slot', { explanation: 'Aurora Hall is unavailable, but there are no conflicts.' }, unavailableRequest()],
    ['claims unavailable for an available slot', { explanation: 'Aurora Hall is unavailable from 11:00 to 12:00.' }, availableRequest()],
    ['mentions an overlap for an available slot', { explanation: 'Aurora Hall is available but overlaps a lecture.' }, availableRequest()],
    ['does not state the status', { explanation: 'Aurora Hall is a nice room.' }, availableRequest()],
    ['invents another time', { explanation: 'Aurora Hall is unavailable because of a booking at 13:00.' }, unavailableRequest()],
    ['invents an am/pm time', { explanation: 'Aurora Hall is unavailable because of a lecture at 1 pm.' }, unavailableRequest()],
    ['names a booking owner', { explanation: 'Aurora Hall is unavailable because it is booked by a teacher.' }, unavailableRequest()],
  ])('E8 — rejects output that is %s', (_name, output, request) => {
    expect(validateExplanationOutput(output, request).ok).toBe(false);
  });

  it('E9 — accepts the requested times in H:MM form and counts sentences', () => {
    const req = { ...availableRequest(), start: '09:00', end: '10:00' };
    expect(validateExplanationOutput({ explanation: 'The room is available from 9:00 to 10:00.' }, req).ok).toBe(true);
    expect(countSentences('One. Two!')).toBe(2);
    expect(countSentences('Ends at 11:00.')).toBe(1);
  });
});

describe('AC4 — timeout, adapter error and invalid output fall back safely', () => {
  it('E10 — normal mode returns a generated explanation that names the confirmed status', async () => {
    const result = await requestExplanation(createMockExplanationAdapter('normal', FAST), unavailableRequest(), false);
    expect(result.kind).toBe('generated');
    if (result.kind === 'generated') {
      expect(result.text).toMatch(/unavailable/);
      expect(result.source).toBe('mock (normal)');
    }
  });

  it('E11 — slow mode times out after the default 3 s and shows the fallback', async () => {
    vi.useFakeTimers();
    const pending = requestExplanation(createMockExplanationAdapter('slow'), availableRequest(), true);
    await vi.advanceTimersByTimeAsync(EXPLANATION_TIMEOUT_MS - 1);
    let settled = false;
    void pending.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const result = await pending;
    expect(result).toMatchObject({ kind: 'fallback', failure: 'timeout', text: fallbackText(true) });
    expect(vi.getTimerCount()).toBe(0); // the slow mock is cancelled, no timer left behind
  });

  it('E12 — error mode (simulated service error / missing key) shows the fallback', async () => {
    const result = await requestExplanation(createMockExplanationAdapter('error', FAST), unavailableRequest(), false);
    expect(result).toMatchObject({ kind: 'fallback', failure: 'adapter-error', text: fallbackText(false) });
  });

  it('E13 — an adapter that throws synchronously is handled like an error', async () => {
    const adapter: ExplanationAdapter = {
      name: 'broken',
      explain: () => {
        throw new Error('boom');
      },
    };
    const result = await requestExplanation(adapter, availableRequest(), true);
    expect(result).toMatchObject({ kind: 'fallback', failure: 'adapter-error', detail: 'boom' });
  });

  it('E14 — invalid mode output is rejected for both statuses', async () => {
    const bad = createMockExplanationAdapter('invalid', FAST);
    expect(await requestExplanation(bad, availableRequest(), true)).toMatchObject({ kind: 'fallback', failure: 'invalid-output' });
    expect(await requestExplanation(bad, unavailableRequest(), false)).toMatchObject({ kind: 'fallback', failure: 'invalid-output' });
  });

  it.each([undefined, null, 42, { explanation: 42 }])('E15 — malformed adapter output %j falls back', async (raw) => {
    const result = await requestExplanation(fixedAdapter(raw), availableRequest(), true);
    expect(result).toMatchObject({ kind: 'fallback', failure: 'invalid-output' });
  });
});

describe('AC1 — the deterministic decision stays authoritative and unchanged', () => {
  it('E16 — explaining (in every mock mode) never changes the decision, the request or the booking data', async () => {
    const room = structuredClone(SAMPLE_ROOMS[0]);
    const bookingsBefore = structuredClone(room.bookings);
    const decision = checkAvailability(room, 780, 800, 600);
    const decisionBefore = structuredClone(decision);
    const request = buildExplanationRequest(room.name, '13:00', '13:20', decision);
    const requestBefore = structuredClone(request);
    Object.freeze(decision);
    Object.freeze(request);

    for (const mode of ['normal', 'slow', 'error', 'invalid'] as const) {
      const adapter = createMockExplanationAdapter(mode, { delayMs: 0, slowDelayMs: 50 });
      await requestExplanation(adapter, request, decision.available, { timeoutMs: 10 });
    }

    expect(decision).toEqual(decisionBefore);
    expect(request).toEqual(requestBefore);
    expect(room.bookings).toEqual(bookingsBefore);
  });

  it('E17 — the adapter receives a frozen copy and cannot mutate it', async () => {
    let mutationError: unknown;
    const adapter: ExplanationAdapter = {
      name: 'mutating',
      explain: async (req) => {
        try {
          (req as ExplanationRequest).isAvailable = true;
        } catch (error) {
          mutationError = error;
        }
        return { explanation: 'Aurora Hall is unavailable from 12:30 to 13:30.' };
      },
    };
    const request = unavailableRequest();
    const result = await requestExplanation(adapter, request, false);
    expect(mutationError).toBeInstanceOf(TypeError);
    expect(request.isAvailable).toBe(false);
    expect(result.kind).toBe('generated');
  });
});
