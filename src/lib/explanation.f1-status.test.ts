// Practice #11, review finding F1 (confirmed): the output check accepted explanations that contradict the
// confirmed status (contractions, "not unavailable", "taken", "fine to reserve"). AC2. Run: npm test
import { describe, it, expect } from 'vitest';
import { validateExplanationOutput } from '@/lib/explanation';
import type { ExplanationRequest } from '@/lib/explanation';

const AVAILABLE: ExplanationRequest = { roomLabel: 'Aurora Hall', start: '11:00', end: '12:00', isAvailable: true, reasonCodes: [] };
const UNAVAILABLE: ExplanationRequest = {
  roomLabel: 'Aurora Hall', start: '12:30', end: '13:30', isAvailable: false, reasonCodes: ['OVERLAP'],
};
const accepted = (text: string, req: ExplanationRequest) => validateExplanationOutput({ explanation: text }, req).ok;

describe('F1 — explanation must not contradict the confirmed status (AC2)', () => {
  it.each([
    "Aurora Hall isn't available from 11:00 to 12:00.",
    'Aurora Hall is available in theory, but it is already taken from 11:00 to 12:00.',
    'Aurora Hall is available from 11:00 to 12:00, but it is occupied.',
    'Aurora Hall is no longer available from 11:00 to 12:00.',
  ])('F1-A rejects for an AVAILABLE slot: %s', (text) => {
    expect(accepted(text, AVAILABLE)).toBe(false);
  });

  it.each([
    'Aurora Hall is not unavailable, so you may reserve it from 12:30 to 13:30.',
    'Aurora Hall is not available? Actually it is fine to reserve from 12:30 to 13:30.',
    'Aurora Hall is unavailable from 12:30 to 13:30, but you can book it anyway.',
  ])('F1-U rejects for an UNAVAILABLE slot: %s', (text) => {
    expect(accepted(text, UNAVAILABLE)).toBe(false);
  });

  it.each([
    ['Aurora Hall is available from 11:00 to 12:00 because the request meets every booking rule.', AVAILABLE],
    ['Aurora Hall is available from 11:00 to 12:00, so you can book this time slot.', AVAILABLE],
    ['Aurora Hall is unavailable from 12:30 to 13:30 because it overlaps an existing booking.', UNAVAILABLE],
    ['Aurora Hall is not available from 12:30 to 13:30 because it overlaps an existing booking.', UNAVAILABLE],
    ["Aurora Hall can't be booked from 12:30 to 13:30 because it overlaps an existing booking.", UNAVAILABLE],
  ] as const)('F1-OK still accepts a correct explanation: %s', (text, req) => {
    expect(accepted(text, req)).toBe(true);
  });
});
