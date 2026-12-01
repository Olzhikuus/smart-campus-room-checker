export interface Booking {
  start: number; // minutes from 00:00
  end: number; // minutes from 00:00
  bookedBy: string;
}

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
  bookings: Booking[];
}

// Machine-readable reason codes, one per entry in Decision.reasons (same order).
// Used by the optional explanation feature so that free-text reasons (which may contain booking owner names)
// never have to be sent to the explanation adapter.
export const REASON_CODES = [
  'INVALID_INTERVAL',
  'NOT_AFTER_NOW',
  'INVALID_CURRENT_TIME',
  'TOO_LONG',
  'ROOM_BLOCKED',
  'OVERLAP',
] as const;

export type ReasonCode = (typeof REASON_CODES)[number];

export type Decision = {
  available: boolean;
  reasons: string[];
  reasonCodes: ReasonCode[];
};

export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function labelToMinutes(label: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(label.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}
