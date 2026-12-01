import { describe, it, expect } from 'vitest';
import { checkAvailability } from './bookingRules';
import type { Booking, Room } from '../types';

const openRoom: Room = { id: 'r1', name: 'Room 1', building: 'B', capacity: 10, equipment: [], blocked: false, bookings: [] };
const blockedRoom: Room = {
  id: 'r2',
  name: 'Room 2',
  building: 'B',
  capacity: 10,
  equipment: [],
  blocked: true,
  blockedReason: 'Maintenance',
  bookings: [],
};

const bookings: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'A', purpose: 'Lecture' },
  { id: 'b2', roomId: 'r2', start: 600, end: 660, bookedBy: 'B', purpose: 'Other' },
];

const NOW = 480;

describe('AC1: interval validity and start after current time', () => {
  it('accepts a valid future interval', () => {
    expect(checkAvailability(openRoom, bookings, 700, 760, NOW).available).toBe(true);
  });

  it('rejects a start before 00:00', () => {
    const result = checkAvailability(openRoom, [], -10, 60, -20);
    expect(result.available).toBe(false);
    expect(result.reasons.join(' ')).toMatch(/00:00–24:00/);
  });

  it('rejects an end after 1440 minutes', () => {
    const result = checkAvailability(openRoom, [], 1400, 1441, NOW);
    expect(result.available).toBe(false);
    expect(result.reasons.join(' ')).toMatch(/00:00–24:00/);
  });

  it('rejects start equal to end', () => {
    expect(checkAvailability(openRoom, [], 700, 700, NOW).available).toBe(false);
  });

  it('rejects start after end', () => {
    expect(checkAvailability(openRoom, [], 760, 700, NOW).available).toBe(false);
  });

  it('rejects a start equal to the current time', () => {
    const result = checkAvailability(openRoom, [], NOW, NOW + 60, NOW);
    expect(result.available).toBe(false);
    expect(result.reasons.join(' ')).toMatch(/after the current time/);
  });

  it('rejects a start in the past', () => {
    expect(checkAvailability(openRoom, [], 400, 460, NOW).available).toBe(false);
  });
});

describe('AC2: maximum booking duration of 120 minutes', () => {
  it('accepts exactly 120 minutes', () => {
    expect(checkAvailability(openRoom, [], 700, 820, NOW).available).toBe(true);
  });

  it('rejects 121 minutes', () => {
    const result = checkAvailability(openRoom, [], 700, 821, NOW);
    expect(result.available).toBe(false);
    expect(result.reasons.join(' ')).toMatch(/cannot exceed 120 minutes/);
  });
});

describe('AC3: blocked rooms', () => {
  it('rejects a request for a blocked room and names the reason', () => {
    const result = checkAvailability(blockedRoom, [], 700, 760, NOW);
    expect(result.available).toBe(false);
    expect(result.reasons.join(' ')).toMatch(/blocked \(Maintenance\)/);
  });
});

describe('AC4: overlap with existing bookings', () => {
  it('rejects an interval that overlaps an existing booking', () => {
    const result = checkAvailability(openRoom, bookings, 630, 690, NOW);
    expect(result.available).toBe(false);
    expect(result.reasons.join(' ')).toMatch(/Overlaps with existing booking: 10:00–11:00/);
  });

  it('rejects an interval that fully contains an existing booking', () => {
    expect(checkAvailability(openRoom, bookings, 590, 670, NOW).available).toBe(false);
  });

  it('allows an interval that ends exactly when a booking starts', () => {
    expect(checkAvailability(openRoom, bookings, 540, 600, NOW).available).toBe(true);
  });

  it('allows an interval that starts exactly when a booking ends', () => {
    expect(checkAvailability(openRoom, bookings, 660, 720, NOW).available).toBe(true);
  });

  it('ignores bookings for other rooms', () => {
    expect(checkAvailability(openRoom, [bookings[1]], 610, 650, NOW).available).toBe(true);
  });
});

describe('AC5: decision output without changing booking data', () => {
  it('returns no reasons when available', () => {
    expect(checkAvailability(openRoom, bookings, 700, 760, NOW)).toEqual({
      available: true,
      reasons: [],
      reasonCodes: [],
    });
  });

  it('does not mutate the booking list or room', () => {
    const snapshot = JSON.stringify({ bookings, openRoom });
    checkAvailability(openRoom, bookings, 630, 690, NOW);
    checkAvailability(blockedRoom, bookings, 700, 760, NOW);
    expect(JSON.stringify({ bookings, openRoom })).toBe(snapshot);
  });
});

describe('reasonCodes (additive, parallel to reasons)', () => {
  it('reports INVALID_TIME for start after end', () => {
    const result = checkAvailability(openRoom, [], 760, 700, NOW);
    expect(result.available).toBe(false);
    expect(result.reasonCodes).toContain('INVALID_TIME');
  });

  it('reports PAST_TIME for a start not after the current time', () => {
    const result = checkAvailability(openRoom, [], NOW, NOW + 60, NOW);
    expect(result.available).toBe(false);
    expect(result.reasonCodes).toContain('PAST_TIME');
  });

  it('reports TOO_LONG when duration exceeds the maximum', () => {
    const result = checkAvailability(openRoom, [], 700, 821, NOW);
    expect(result.available).toBe(false);
    expect(result.reasonCodes).toContain('TOO_LONG');
  });

  it('reports BLOCKED for a blocked room', () => {
    const result = checkAvailability(blockedRoom, [], 700, 760, NOW);
    expect(result.available).toBe(false);
    expect(result.reasonCodes).toContain('BLOCKED');
  });

  it('reports OVERLAP when the request overlaps an existing booking', () => {
    const result = checkAvailability(openRoom, bookings, 630, 690, NOW);
    expect(result.available).toBe(false);
    expect(result.reasonCodes).toContain('OVERLAP');
  });

  it('reports no reason codes when available', () => {
    const result = checkAvailability(openRoom, bookings, 700, 760, NOW);
    expect(result.available).toBe(true);
    expect(result.reasonCodes).toEqual([]);
  });

  it('keeps reasonCodes parallel in length to reasons', () => {
    const result = checkAvailability(blockedRoom, bookings, 760, 700, NOW);
    expect(result.reasonCodes.length).toBe(result.reasons.length);
  });
});
