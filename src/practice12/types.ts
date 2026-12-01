// Practice #12 — types of the common contract (docs/common_contract.md, "Inputs" and "Outputs").

export const STATUSES = ['AVAILABLE', 'UNAVAILABLE', 'INVALID_INPUT'] as const;
export type Status = (typeof STATUSES)[number];

export type ContractReasonCode =
  | 'OK'
  | 'ROOM_BLOCKED'
  | 'OVERLAP'
  | 'INVALID_CURRENT_TIME'
  | 'INVALID_START_TIME'
  | 'INVALID_DURATION'
  | 'START_NOT_IN_FUTURE'
  | 'ENDS_AFTER_MIDNIGHT'
  | 'INTERNAL_ERROR'; // Assignment #06 FIX-B: internal failure, fail closed

/** One fixed, fictional booking (times as HH:MM, half-open interval [start, end)). */
export type ContractBooking = {
  readonly id: string;
  readonly start: string;
  readonly end: string;
  readonly label: string;
};

/** The form fields exactly as the user typed them. */
export type RawRequest = {
  startTime: string;
  durationMinutes: string;
  roomBlocked: boolean;
  currentTime: string;
};

/** A request that passed rules 1–5. All times in whole minutes from 00:00. */
export type ParsedRequest = {
  start: number;
  end: number;
  durationMinutes: number;
  currentTime: number;
  roomBlocked: boolean;
};

/** Contract output. `available` is true only for AVAILABLE. */
export type CheckResult = {
  status: Status;
  available: boolean;
  reasonCode: ContractReasonCode;
  message: string;
};
