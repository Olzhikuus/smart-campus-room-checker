// Practice #12 — visible messages, copied word for word from docs/common_contract.md ("Visible messages").
// Placeholders {start}, {end}, {bStart}, {bEnd}, {now} are filled with HH:MM labels.
import type { ContractReasonCode } from './types';

export const MESSAGE_TEMPLATES: Record<ContractReasonCode, string> = {
  OK: 'Available: Room 204 is free from {start} to {end}.',
  ROOM_BLOCKED: 'Unavailable: Room 204 is blocked for maintenance.',
  OVERLAP: 'Unavailable: {start}–{end} overlaps an existing booking ({bStart}–{bEnd}).',
  INVALID_CURRENT_TIME: 'Invalid input: the current time must be in HH:MM format.',
  INVALID_START_TIME: 'Invalid input: enter a start time in HH:MM format (00:00–23:59).',
  INVALID_DURATION: 'Invalid input: duration must be a whole number from 1 to 120 minutes.',
  START_NOT_IN_FUTURE: 'Invalid input: the start time must be later than the current time ({now}).',
  ENDS_AFTER_MIDNIGHT: 'Invalid input: the booking must end by 24:00.',
  INTERNAL_ERROR: 'Unavailable: the check could not be completed (internal error). No booking was changed.',
};

/** Fills a template. Throws if a placeholder has no value, so a half-filled message can never be shown. */
export function formatMessage(code: ContractReasonCode, params: Record<string, string> = {}): string {
  return MESSAGE_TEMPLATES[code].replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = params[key];
    if (value === undefined) throw new Error(`Missing value for {${key}} in message ${code}`);
    return value;
  });
}

/** Issue #1: specific text for a whole-number duration above 120 minutes (reason code stays INVALID_DURATION).
 *  `minutes` is the digits-only text the user typed, without leading zeros, so no raw input reaches the page. */
export function durationTooLongMessage(minutes: string): string {
  const shown = minutes.replace(/^0+(?=\d)/, '');
  // Review S2/P2 (PR #3): do not echo very long digit strings — the message would grow with the input.
  const what = shown.length <= 4 ? `${shown} minutes` : 'the requested duration';
  return `Invalid input: ${what} is longer than the 120-minute maximum. Choose 120 minutes or less.`;
}
