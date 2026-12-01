import type { CheckResult } from './types';

const TIME_RE = /^(\d{2}):(\d{2})$/;
const MAX_DURATION = 120;
const MINUTES_PER_DAY = 1440;

export function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value);
}

export function isValidTime(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = TIME_RE.exec(value);
  if (!match) return false;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function parseTime(value: string): number | null {
  const match = TIME_RE.exec(value);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export type ValidationResult =
  | { ok: true; start: number; duration: number }
  | { ok: false; result: CheckResult };

// Rules 1–3, first match wins.
export function validateInput(input: {
  startTime: unknown;
  durationMinutes: unknown;
  now: number;
}): ValidationResult {
  const { startTime, durationMinutes, now } = input;

  // Rule 1: INVALID_INPUT
  if (!isValidTime(startTime) || !isWholeNumber(durationMinutes)) {
    return {
      ok: false,
      result: {
        status: 'VALIDATION_ERROR',
        available: false,
        reasonCode: 'INVALID_INPUT',
        message: 'Enter a start time (HH:MM) and a whole number of minutes.',
      },
    };
  }

  const start = parseTime(startTime) as number;

  // Rule 2: PAST_TIME
  if (start <= now) {
    return {
      ok: false,
      result: {
        status: 'VALIDATION_ERROR',
        available: false,
        reasonCode: 'PAST_TIME',
        message: `Start time must be in the future (after ${hhmm(now)}).`,
      },
    };
  }

  const duration = durationMinutes;

  // Rule 3: INVALID_DURATION (one reason code, a specific message per case)
  if (duration <= 0 || duration > MAX_DURATION || start + duration > MINUTES_PER_DAY) {
    let message = 'Duration must be between 1 and 120 minutes.';
    if (duration > MAX_DURATION) {
      message = `Duration is too long: you entered ${duration} minutes. The maximum booking length is ${MAX_DURATION} minutes (2 hours).`;
    } else if (duration <= 0) {
      message = 'Duration must be at least 1 minute.';
    } else {
      message = 'The booking must end by 24:00. Choose an earlier start time or a shorter duration.';
    }
    return {
      ok: false,
      result: {
        status: 'VALIDATION_ERROR',
        available: false,
        reasonCode: 'INVALID_DURATION',
        message,
      },
    };
  }

  return { ok: true, start, duration };
}

export function hhmm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export { MAX_DURATION };
