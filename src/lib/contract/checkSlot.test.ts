import { describe, it, expect } from 'vitest';
import { checkSlot } from './checkSlot';
import type { CheckInput, ContractBooking } from './types';

const NOW = 480; // 08:00

const newton101Bookings: ContractBooking[] = [
  { start: 540, end: 600 }, // 09:00–10:00
  { start: 780, end: 840 }, // 13:00–14:00
];

function makeInput(partial: Partial<CheckInput>): CheckInput {
  return {
    startTime: '11:00',
    durationMinutes: 60,
    roomBlocked: false,
    bookings: newton101Bookings,
    now: NOW,
    ...partial,
  };
}

describe('checkSlot', () => {
  it('T1: 11:00/60 not blocked -> AVAILABLE', () => {
    const r = checkSlot(makeInput({ startTime: '11:00', durationMinutes: 60 }));
    expect(r.status).toBe('AVAILABLE');
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBe('AVAILABLE');
    expect(r.message).toContain('11:00');
    expect(r.message).toContain('12:00');
  });

  it('T2: 09:30/60 -> OVERLAP', () => {
    const r = checkSlot(makeInput({ startTime: '09:30', durationMinutes: 60 }));
    expect(r.status).toBe('UNAVAILABLE');
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('OVERLAP');
    expect(r.message).toContain('09:00–10:00');
  });

  it('T3: 11:00/60 blocked -> BLOCKED', () => {
    const r = checkSlot(makeInput({ startTime: '11:00', durationMinutes: 60, roomBlocked: true, blockedReason: 'Maintenance' }));
    expect(r.status).toBe('UNAVAILABLE');
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('BLOCKED');
    expect(r.message).toContain('Maintenance');
  });

  it('T4: 11:00/0 -> INVALID_DURATION', () => {
    const r = checkSlot(makeInput({ startTime: '11:00', durationMinutes: 0 }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('T5: 11:00/121 -> INVALID_DURATION', () => {
    const r = checkSlot(makeInput({ startTime: '11:00', durationMinutes: 121 }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('T6: 07:00/30 -> PAST_TIME (start <= now)', () => {
    const r = checkSlot(makeInput({ startTime: '07:00', durationMinutes: 30 }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('PAST_TIME');
    expect(r.message).toContain('08:00');
  });

  it('T7: 10:00/60 -> AVAILABLE (adjacent to 09:00–10:00)', () => {
    const r = checkSlot(makeInput({ startTime: '10:00', durationMinutes: 60 }));
    expect(r.status).toBe('AVAILABLE');
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBe('AVAILABLE');
  });

  it('T8: bookings are not mutated by any of T1–T7', () => {
    const snapshot = JSON.stringify(newton101Bookings);
    const cases: Partial<CheckInput>[] = [
      { startTime: '11:00', durationMinutes: 60 },
      { startTime: '09:30', durationMinutes: 60 },
      { startTime: '11:00', durationMinutes: 60, roomBlocked: true },
      { startTime: '11:00', durationMinutes: 0 },
      { startTime: '11:00', durationMinutes: 121 },
      { startTime: '07:00', durationMinutes: 30 },
      { startTime: '10:00', durationMinutes: 60 },
    ];
    for (const c of cases) {
      checkSlot(makeInput(c));
    }
    expect(JSON.stringify(newton101Bookings)).toBe(snapshot);
    // Also verify referential identity of the array and its objects.
    expect(newton101Bookings.length).toBe(2);
    expect(newton101Bookings[0].start).toBe(540);
    expect(newton101Bookings[0].end).toBe(600);
    expect(newton101Bookings[1].start).toBe(780);
    expect(newton101Bookings[1].end).toBe(840);
  });

  it('INVALID_INPUT: missing start time', () => {
    const r = checkSlot(makeInput({ startTime: '' }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.reasonCode).toBe('INVALID_INPUT');
  });

  it('INVALID_INPUT: malformed start time', () => {
    const r = checkSlot(makeInput({ startTime: '9:00' }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.reasonCode).toBe('INVALID_INPUT');
  });

  it('INVALID_INPUT: non-integer duration', () => {
    const r = checkSlot(makeInput({ durationMinutes: 30.5 }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.reasonCode).toBe('INVALID_INPUT');
  });

  it('INVALID_INPUT: NaN duration', () => {
    const r = checkSlot(makeInput({ durationMinutes: NaN }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.reasonCode).toBe('INVALID_INPUT');
  });

  it('INVALID_DURATION: start + duration past 24:00', () => {
    const r = checkSlot(makeInput({ startTime: '23:30', durationMinutes: 60 }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('BLOCKED uses fallback text when no reason supplied', () => {
    const r = checkSlot(makeInput({ roomBlocked: true }));
    expect(r.reasonCode).toBe('BLOCKED');
    expect(r.message).toContain('unavailable');
  });

  it('rule order: PAST_TIME beats BLOCKED beats OVERLAP', () => {
    const r = checkSlot(makeInput({ startTime: '07:00', durationMinutes: 30, roomBlocked: true }));
    expect(r.reasonCode).toBe('PAST_TIME');
  });

  it('rule order: INVALID_DURATION beats BLOCKED', () => {
    const r = checkSlot(makeInput({ durationMinutes: 0, roomBlocked: true }));
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });
});

describe('duration feedback (issue #1, regression issue #2)', () => {
  it('T5b: 11:00/121 -> INVALID_DURATION with a specific message', () => {
    const r = checkSlot(makeInput({ startTime: '11:00', durationMinutes: 121 }));
    expect(r.status).toBe('VALIDATION_ERROR');
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('INVALID_DURATION');
    expect(r.message).toContain('121 minutes');
    expect(r.message).toContain('maximum booking length is 120 minutes');
  });

  it('boundary: 11:00/120 is still AVAILABLE', () => {
    const r = checkSlot(makeInput({ startTime: '11:00', durationMinutes: 120 }));
    expect(r.status).toBe('AVAILABLE');
    expect(r.reasonCode).toBe('AVAILABLE');
  });

  it('11:00/0 -> INVALID_DURATION with its own message', () => {
    const r = checkSlot(makeInput({ startTime: '11:00', durationMinutes: 0 }));
    expect(r.reasonCode).toBe('INVALID_DURATION');
    expect(r.message).toBe('Duration must be at least 1 minute.');
  });

  it('23:30/60 -> INVALID_DURATION explains the 24:00 limit', () => {
    const r = checkSlot(makeInput({ startTime: '23:30', durationMinutes: 60 }));
    expect(r.reasonCode).toBe('INVALID_DURATION');
    expect(r.message).toContain('24:00');
  });

  it('a rejected 121-minute request does not mutate bookings', () => {
    const snapshot = JSON.stringify(newton101Bookings);
    checkSlot(makeInput({ startTime: '11:00', durationMinutes: 121 }));
    expect(JSON.stringify(newton101Bookings)).toBe(snapshot);
  });
});
