// Practice #12 — the one fictional room and its fixed fictional bookings (docs/common_contract.md, "Scope").
// No names or personal data. Frozen so that no check can modify them (AC5).
import type { ContractBooking } from './types';

export const ROOM_NAME = 'Room 204 (fictional seminar room)';

export const BOOKINGS: readonly ContractBooking[] = Object.freeze([
  Object.freeze({ id: 'B1', start: '09:00', end: '10:00', label: 'Fictional lecture A' }),
  Object.freeze({ id: 'B2', start: '13:00', end: '14:30', label: 'Fictional workshop B' }),
]);

/** Demo clock default (contract: "current time" input, default 08:00). */
export const DEFAULT_CURRENT_TIME = '08:00';
