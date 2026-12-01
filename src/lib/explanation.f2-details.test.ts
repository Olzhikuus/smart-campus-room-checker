// Practice #11, review finding F2 (confirmed): the output check let invented times ("14.00", "2 o'clock")
// and invented booking details (a person's name, a lecture) through. AC2 "no invented booking details". Run: npm test
import { describe, it, expect } from 'vitest';
import { validateExplanationOutput } from '@/lib/explanation';
import type { ExplanationRequest } from '@/lib/explanation';

const UNAVAILABLE: ExplanationRequest = {
  roomLabel: 'Aurora Hall', start: '12:30', end: '13:30', isAvailable: false, reasonCodes: ['OVERLAP'],
};
const BLOCKED: ExplanationRequest = {
  roomLabel: 'Cascade Room', start: '10:30', end: '13:00', isAvailable: false, reasonCodes: ['TOO_LONG', 'ROOM_BLOCKED'],
};
const accepted = (text: string, req: ExplanationRequest = UNAVAILABLE) => validateExplanationOutput({ explanation: text }, req).ok;

describe('F2 — no invented times or booking details (AC2)', () => {
  it.each([
    'Aurora Hall is unavailable from 12:30 to 13:30 because a lecture runs until 14.00.',
    'Aurora Hall is unavailable from 12:30 to 13:30 because it overlaps a booking until 14h00.',
    "Aurora Hall is unavailable from 12:30 to 13:30 until 2 o'clock.",
    'Aurora Hall is unavailable from 12:30 to 13:30 because it overlaps a booking until noon.',
    'Aurora Hall is unavailable from 12:30 to 13:30 because Dr. Patel reserved it for Calculus I.',
    'Aurora Hall is unavailable from 12:30 to 13:30 because Ms Lee has a study group there.',
    'Aurora Hall is unavailable from 12:30 to 13:30 because a meeting overlaps that slot.',
  ])('F2-X rejects: %s', (text) => {
    expect(accepted(text)).toBe(false);
  });

  it.each([
    ['Aurora Hall is unavailable from 12:30 to 13:30 because it overlaps an existing booking.', UNAVAILABLE],
    ['Cascade Room is not available from 10:30 to 13:00 because the booking is longer than the 120-minute limit and the room is blocked.', BLOCKED],
    ['Cascade Room is unavailable from 10:30 to 13:00 because the booking would be longer than 120 minutes and the room is blocked.', BLOCKED],
  ] as const)('F2-OK still accepts a factual explanation: %s', (text, req) => {
    expect(accepted(text, req)).toBe(true);
  });
});
