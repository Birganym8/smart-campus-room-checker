import type { Room, Booking, AvailabilityResult, ReasonCode } from '../types';
import { minutesToTime } from './time';

export const MINUTES_PER_DAY = 1440;
export const MAX_BOOKING_MINUTES = 120;

export function isValidTimeRange(start: number, end: number): boolean {
  return start >= 0 && end <= MINUTES_PER_DAY && start < end;
}

export function isWithinMaxDuration(start: number, end: number): boolean {
  return end - start <= MAX_BOOKING_MINUTES;
}

export function overlapsBooking(start: number, end: number, booking: Booking): boolean {
  return start < booking.end && end > booking.start;
}

export function checkAvailability(
  room: Room,
  allBookings: Booking[],
  start: number,
  end: number,
  currentTime: number,
): AvailabilityResult {
  const reasons: string[] = [];
  const reasonCodes: ReasonCode[] = [];

  if (!isValidTimeRange(start, end)) {
    reasons.push('Time interval must be within 00:00–24:00 with start before end.');
    reasonCodes.push('INVALID_TIME');
  }
  if (start <= currentTime) {
    reasons.push(`Start time must be after the current time (${minutesToTime(currentTime)}).`);
    reasonCodes.push('PAST_TIME');
  }

  if (!isWithinMaxDuration(start, end)) {
    reasons.push(`Booking duration cannot exceed ${MAX_BOOKING_MINUTES} minutes.`);
    reasonCodes.push('TOO_LONG');
  }

  if (room.blocked) {
    reasons.push(`${room.name} is currently blocked${room.blockedReason ? ` (${room.blockedReason})` : ''}.`);
    reasonCodes.push('BLOCKED');
  }

  const overlaps = allBookings.filter(
    (b) => b.roomId === room.id && overlapsBooking(start, end, b),
  );
  if (overlaps.length > 0) {
    const detail = overlaps.map((b) => `${minutesToTime(b.start)}–${minutesToTime(b.end)}`).join(', ');
    reasons.push(`Overlaps with existing booking${overlaps.length > 1 ? 's' : ''}: ${detail}.`);
    reasonCodes.push('OVERLAP');
  }

  return { available: reasons.length === 0, reasons, reasonCodes };
}
