import { minutesToLabel } from '@/types';
import type { Booking, Decision, ReasonCode, Room } from '@/types';

const MINUTES_PER_DAY = 1440;
const MAX_DURATION = 120;

function overlaps(a: Booking, start: number, end: number): boolean {
  // Touching endpoints are allowed: [a.start, a.end) vs [start, end)
  return start < a.end && a.start < end;
}

export function checkAvailability(
  room: Room,
  start: number,
  end: number,
  currentTime: number
): Decision {
  const reasons: string[] = [];
  // reasonCodes[i] names the rule behind reasons[i]. Added for the optional explanation feature only;
  // the rules and the available/reasons result are unchanged.
  const reasonCodes: ReasonCode[] = [];

  // AC1: valid interval and start after current time.
  // Fail closed on values that are not whole minutes (NaN, fractions): every comparison with NaN is false,
  // so without the isInteger checks NaN would skip every rule below and be reported as available.
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > MINUTES_PER_DAY || start >= end) {
    reasons.push('The start time must be earlier than the end time, and both must fall within 00:00–24:00.');
    reasonCodes.push('INVALID_INTERVAL');
  } else if (!Number.isInteger(currentTime)) {
    reasons.push('The current time is not a valid time of day.');
    reasonCodes.push('INVALID_CURRENT_TIME');
  } else if (start <= currentTime) {
    reasons.push(`The start time must be after the current time (${minutesToLabel(currentTime)}).`);
    reasonCodes.push('NOT_AFTER_NOW');
  }

  // AC2: duration limit
  if (end - start > MAX_DURATION) {
    reasons.push('Bookings cannot be longer than 120 minutes.');
    reasonCodes.push('TOO_LONG');
  }

  // AC3: blocked room
  if (room.blocked) {
    reasons.push('This room is currently blocked and cannot be booked.');
    reasonCodes.push('ROOM_BLOCKED');
  }

  // AC4: overlap with existing bookings (only when the interval itself is valid)
  if (start < end) {
    const conflicts = room.bookings.filter((b) => overlaps(b, start, end));
    for (const c of conflicts) {
      reasons.push(
        `Overlaps an existing booking (${minutesToLabel(c.start)}–${minutesToLabel(c.end)}): ${c.bookedBy}.`
      );
      reasonCodes.push('OVERLAP');
    }
  }

  return { available: reasons.length === 0, reasons, reasonCodes };
}
