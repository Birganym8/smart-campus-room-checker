import type { CheckInput, CheckResult, ContractBooking } from './types';
import { validateInput, hhmm } from './validate';

// Pure. Rules 1–6, first match wins. Never mutates bookings.
export function checkSlot(input: CheckInput): CheckResult {
  const validated = validateInput({
    startTime: input.startTime,
    durationMinutes: input.durationMinutes,
    now: input.now,
  });
  if (!validated.ok) {
    return validated.result;
  }

  const start = validated.start;
  const end = start + validated.duration;

  // Rule 4: BLOCKED
  if (input.roomBlocked) {
    return {
      status: 'UNAVAILABLE',
      available: false,
      reasonCode: 'BLOCKED',
      message: `Room is blocked: ${input.blockedReason ?? 'unavailable'}.`,
    };
  }

  // Rule 5: OVERLAP (touching is allowed)
  const overlap = findOverlap(start, end, input.bookings);
  if (overlap) {
    return {
      status: 'UNAVAILABLE',
      available: false,
      reasonCode: 'OVERLAP',
      message: `Overlaps existing booking ${hhmm(overlap.start)}–${hhmm(overlap.end)}.`,
    };
  }

  // Rule 6: AVAILABLE
  return {
    status: 'AVAILABLE',
    available: true,
    reasonCode: 'AVAILABLE',
    message: `Available from ${hhmm(start)} to ${hhmm(end)}.`,
  };
}

export function findOverlap(start: number, end: number, bookings: ContractBooking[]): ContractBooking | null {
  for (const b of bookings) {
    if (start < b.end && end > b.start) {
      return b;
    }
  }
  return null;
}
