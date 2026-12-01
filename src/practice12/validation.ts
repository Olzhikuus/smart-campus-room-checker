// Practice #12 — input validation, rules 1–5 of docs/common_contract.md ("Rule order").
// Pure function: raw form strings in, a parsed request or an INVALID_INPUT result out. No bookings, no clock, no I/O.
import { minutesToLabel } from '@/types';
import { durationTooLongMessage, formatMessage } from './messages';
import type { CheckResult, ContractReasonCode, ParsedRequest, RawRequest } from './types';

export const MAX_DURATION = 120;
export const MINUTES_PER_DAY = 1440;

export type ValidationResult = { ok: true; request: ParsedRequest } | { ok: false; result: CheckResult };

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Strict "HH:MM" (two digits each, 00:00–23:59) → minutes from 00:00, otherwise null. Surrounding spaces are ignored. */
export function parseHHMM(text: string): number | null {
  const m = HHMM.exec(text.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Whole number of minutes 1…120 (digits only), otherwise null. */
function parseDuration(text: string): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= MAX_DURATION ? n : null;
}

function invalid(reasonCode: ContractReasonCode, params?: Record<string, string>): ValidationResult {
  return {
    ok: false,
    result: { status: 'INVALID_INPUT', available: false, reasonCode, message: formatMessage(reasonCode, params) },
  };
}

export function validateRequest(raw: RawRequest): ValidationResult {
  // 1. current time (demo clock)
  const currentTime = parseHHMM(raw.currentTime);
  if (currentTime === null) return invalid('INVALID_CURRENT_TIME');

  // 2. start time
  const start = parseHHMM(raw.startTime);
  if (start === null) return invalid('INVALID_START_TIME');

  // 3. duration (AC2, AC6)
  const durationMinutes = parseDuration(raw.durationMinutes);
  if (durationMinutes === null) {
    // Issue #1: a whole number above the maximum gets a specific message; reason code and status are unchanged.
    const asked = raw.durationMinutes.trim();
    if (/^\d+$/.test(asked) && Number(asked) > MAX_DURATION) {
      return { ok: false, result: { status: 'INVALID_INPUT', available: false, reasonCode: 'INVALID_DURATION', message: durationTooLongMessage(asked) } };
    }
    return invalid('INVALID_DURATION');
  }

  // 4. start strictly after the current time (AC1, AC6)
  if (start <= currentTime) return invalid('START_NOT_IN_FUTURE', { now: minutesToLabel(currentTime) });

  // 5. single-day scope: must end by 24:00
  const end = start + durationMinutes;
  if (end > MINUTES_PER_DAY) return invalid('ENDS_AFTER_MIDNIGHT');

  return { ok: true, request: { start, end, durationMinutes, currentTime, roomBlocked: raw.roomBlocked } };
}
