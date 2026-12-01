export type CheckStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'VALIDATION_ERROR';

export type CheckReasonCode =
  | 'AVAILABLE'
  | 'OVERLAP'
  | 'BLOCKED'
  | 'PAST_TIME'
  | 'INVALID_DURATION'
  | 'INVALID_INPUT';

export interface ContractBooking {
  start: number; // minutes since midnight
  end: number; // minutes since midnight
}

export interface CheckInput {
  startTime: string; // "HH:MM"
  durationMinutes: number;
  roomBlocked: boolean;
  blockedReason?: string;
  bookings: ContractBooking[];
  now: number; // minutes since midnight
}

export interface CheckResult {
  status: CheckStatus;
  available: boolean;
  reasonCode: CheckReasonCode;
  message: string;
}
