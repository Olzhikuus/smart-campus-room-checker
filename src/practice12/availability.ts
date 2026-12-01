// Practice #12 — availability calculation, rules 6–8 of docs/common_contract.md.
// Pure: the blocked-room and overlap decisions come from the frozen engine `checkAvailability`
// (src/lib/availability.ts); this file only maps its result to the contract output. Bookings are never written (AC5).
import { checkAvailability } from '@/lib/availability';
import { minutesToLabel } from '@/types';
import type { Booking, Room } from '@/types';
import { BOOKINGS, ROOM_NAME } from './bookings';
import { formatMessage } from './messages';
import { parseHHMM, validateRequest } from './validation';
import type { CheckResult, ContractBooking, ParsedRequest, RawRequest } from './types';

function toMinutes(label: string, field: string, allowEndOfDay: boolean): number {
  // Only a booking END may be 24:00 (end of day); everything else uses the strict HH:MM parser.
  const value = allowEndOfDay && label === '24:00' ? 1440 : parseHHMM(label);
  if (value === null) throw new Error(`Booking ${field} "${label}" is not HH:MM`);
  return value;
}

/** Converts a contract booking into the engine's shape. Creates new objects; the input is only read.
 *  Assignment #06 FIX-A (review F3): an inverted or empty booking would never overlap and silently make the room
 *  look free, so invalid booking data now fails closed (throws; the UI shows INTERNAL_ERROR via safeCheck). */
function toEngineBooking(b: ContractBooking): Booking {
  const start = toMinutes(b.start, `${b.id}.start`, false);
  const end = toMinutes(b.end, `${b.id}.end`, true);
  if (start >= end) throw new Error(`Booking ${b.id} has start ${b.start} not before end ${b.end}`);
  return { start, end, bookedBy: b.label };
}

function engineRoom(blocked: boolean, bookings: readonly ContractBooking[]): Room {
  return {
    id: 'p12-room-204',
    name: ROOM_NAME,
    building: 'Fictional campus',
    capacity: 20,
    blocked,
    bookings: bookings.map(toEngineBooking),
  };
}

/**
 * Rules 6–8 for a request that already passed validation (rules 1–5).
 * Throws if the engine reports anything other than ROOM_BLOCKED / OVERLAP, because that means
 * the request skipped validation; failing loudly is safer than reporting AVAILABLE or guessing a code.
 */
export function evaluateRequest(req: ParsedRequest, bookings: readonly ContractBooking[]): CheckResult {
  const decision = checkAvailability(engineRoom(req.roomBlocked, bookings), req.start, req.end, req.currentTime);
  const start = minutesToLabel(req.start);
  const end = minutesToLabel(req.end);

  const unexpected = decision.reasonCodes.filter((c) => c !== 'ROOM_BLOCKED' && c !== 'OVERLAP');
  if (unexpected.length > 0) {
    throw new Error(`Unexpected rule result from checkAvailability: ${unexpected.join(', ')}`);
  }

  // 6. blocked room (AC4) — checked before overlap, as in the contract's rule order
  if (decision.reasonCodes.includes('ROOM_BLOCKED')) {
    return { status: 'UNAVAILABLE', available: false, reasonCode: 'ROOM_BLOCKED', message: formatMessage('ROOM_BLOCKED') };
  }

  // 7. overlap (AC3). The engine does not say which booking conflicts, so ask it once per booking,
  //    in list order, and report the first one that it flags.
  if (decision.reasonCodes.includes('OVERLAP')) {
    const first = bookings.find((b) =>
      checkAvailability(engineRoom(false, [b]), req.start, req.end, req.currentTime).reasonCodes.includes('OVERLAP')
    );
    if (!first) throw new Error('Unexpected rule result from checkAvailability: OVERLAP without a booking');
    return {
      status: 'UNAVAILABLE',
      available: false,
      reasonCode: 'OVERLAP',
      message: formatMessage('OVERLAP', { start, end, bStart: first.start, bEnd: first.end }),
    };
  }

  // 8. otherwise available
  return { status: 'AVAILABLE', available: true, reasonCode: 'OK', message: formatMessage('OK', { start, end }) };
}

/** Full check: validation (rules 1–5), then availability (rules 6–8). */
export function checkRequest(raw: RawRequest, bookings: readonly ContractBooking[] = BOOKINGS): CheckResult {
  const v = validateRequest(raw);
  return v.ok ? evaluateRequest(v.request, bookings) : v.result;
}

/** Assignment #06 FIX-B (review F2): the UI must never fail silently. Any internal error (bad booking data,
 *  unexpected engine result, missing message value) becomes a visible UNAVAILABLE / INTERNAL_ERROR decision —
 *  fail closed: never AVAILABLE, and no booking is touched. */
export function safeCheck(raw: RawRequest, bookings: readonly ContractBooking[] = BOOKINGS): CheckResult {
  try {
    return checkRequest(raw, bookings);
  } catch {
    return { status: 'UNAVAILABLE', available: false, reasonCode: 'INTERNAL_ERROR', message: formatMessage('INTERNAL_ERROR') };
  }
}
