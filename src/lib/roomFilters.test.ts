import { describe, it, expect } from 'vitest';
import { filterRooms, parseAttendees } from './roomFilters';
import { checkAvailability } from './bookingRules';
import { rooms } from '../sampleData';
import type { Room, RoomFilterCriteria } from '../types';

function findRoom(id: string): Room {
  const room = rooms.find((r) => r.id === id);
  if (!room) throw new Error(`room ${id} not found`);
  return room;
}

describe('F1: capacity filtering', () => {
  it('includes a room whose capacity exactly equals attendees', () => {
    const room = findRoom('turing-201');
    expect(room.capacity).toBe(25);
    const result = filterRooms(rooms, { attendees: 25 });
    expect(result.some((r) => r.id === 'turing-201')).toBe(true);
  });

  it('excludes a room with insufficient capacity', () => {
    const room = findRoom('curie-301');
    expect(room.capacity).toBe(20);
    const result = filterRooms(rooms, { attendees: 21 });
    expect(result.some((r) => r.id === 'curie-301')).toBe(false);
  });
});

describe('F2: equipment filtering', () => {
  it('includes a room that has all required equipment', () => {
    const result = filterRooms(rooms, { requiredEquipment: ['projector', 'whiteboard'] });
    expect(result.some((r) => r.id === 'newton-101')).toBe(true);
  });

  it('excludes a room with only a partial equipment match', () => {
    const result = filterRooms(rooms, { requiredEquipment: ['projector', 'whiteboard'] });
    expect(result.some((r) => r.id === 'curie-301')).toBe(false);
  });
});

describe('empty / undefined criteria', () => {
  it('returns all rooms when criteria is empty', () => {
    expect(filterRooms(rooms, {})).toHaveLength(rooms.length);
  });

  it('returns all rooms when attendees is undefined and equipment is empty', () => {
    const criteria: RoomFilterCriteria = { requiredEquipment: [] };
    expect(filterRooms(rooms, criteria)).toHaveLength(rooms.length);
  });

  it('returns all rooms when attendees is 0', () => {
    expect(filterRooms(rooms, { attendees: 0 })).toHaveLength(rooms.length);
  });
});

describe('no match', () => {
  it('returns an empty array when no room matches', () => {
    const result = filterRooms(rooms, { attendees: 999 });
    expect(result).toEqual([]);
  });

  it('returns an empty array when required equipment does not exist on any room', () => {
    const result = filterRooms(rooms, { requiredEquipment: ['teleporter'] });
    expect(result).toEqual([]);
  });
});

describe('F3: blocked rooms never available', () => {
  it('still reports a blocked room as unavailable even when it passes the filter', () => {
    const blocked = findRoom('newton-102');
    expect(blocked.blocked).toBe(true);
    const filtered = filterRooms(rooms, { requiredEquipment: ['microphone'] });
    expect(filtered.some((r) => r.id === 'newton-102')).toBe(true);
    const result = checkAvailability(blocked, blocked.bookings, 700, 760, 480);
    expect(result.available).toBe(false);
  });
});

describe('purity', () => {
  it('does not mutate the input rooms array or room objects', () => {
    const snapshot = JSON.stringify(rooms);
    const criteria: RoomFilterCriteria = { attendees: 30, requiredEquipment: ['projector'] };
    filterRooms(rooms, criteria);
    expect(JSON.stringify(rooms)).toBe(snapshot);
  });

  it('does not mutate the criteria object', () => {
    const criteria: RoomFilterCriteria = { attendees: 30, requiredEquipment: ['projector'] };
    const snapshot = JSON.stringify(criteria);
    filterRooms(rooms, criteria);
    expect(JSON.stringify(criteria)).toBe(snapshot);
  });
});

describe('integration: filter → select room → checkAvailability', () => {
  const NOW = 480;

  it('selects a filtered room and checks availability against its own bookings', () => {
    const filtered = filterRooms(rooms, { requiredEquipment: ['projector', 'whiteboard'] });
    const newton101 = filtered.find((r) => r.id === 'newton-101');
    expect(newton101).toBeDefined();
    const room = newton101!;

    // 540-600 is already booked (b1) -> should be unavailable
    const overlapping = checkAvailability(room, room.bookings, 540, 600, NOW);
    expect(overlapping.available).toBe(false);
    expect(overlapping.reasons.join(' ')).toMatch(/Overlaps/);

    // 660-720 is free -> should be available
    const free = checkAvailability(room, room.bookings, 660, 720, NOW);
    expect(free.available).toBe(true);
  });

  it('switching to a different room changes the verdict for the same time slot', () => {
    const filtered = filterRooms(rooms, { requiredEquipment: ['whiteboard'] });
    const newton101 = filtered.find((r) => r.id === 'newton-101')!;
    const turing201 = filtered.find((r) => r.id === 'turing-201')!;

    // 540-600: Newton 101 is booked (b1), Turing 201 is free
    const newtonResult = checkAvailability(newton101, newton101.bookings, 540, 600, NOW);
    const turingResult = checkAvailability(turing201, turing201.bookings, 540, 600, NOW);

    expect(newtonResult.available).toBe(false);
    expect(turingResult.available).toBe(true);
  });

  it('uses the selected room’s own bookings, not bookings from other rooms', () => {
    const curie301 = findRoom('curie-301');
    // 540-600 is a booking on newton-101 (b1), not on curie-301
    const result = checkAvailability(curie301, curie301.bookings, 540, 600, NOW);
    expect(result.available).toBe(true);
  });
});

describe('parseAttendees', () => {
  it('returns null for an empty string', () => {
    expect(parseAttendees('')).toBe(null);
    expect(parseAttendees('   ')).toBe(null);
  });

  it('returns a positive integer for valid input', () => {
    expect(parseAttendees('1')).toBe(1);
    expect(parseAttendees('  25  ')).toBe(25);
    expect(parseAttendees('999')).toBe(999);
  });

  it('rejects zero', () => {
    expect(parseAttendees('0')).toBe(null);
  });

  it('rejects negative values', () => {
    expect(parseAttendees('-5')).toBe(null);
    expect(parseAttendees('-1')).toBe(null);
  });

  it('rejects decimal values', () => {
    expect(parseAttendees('1.5')).toBe(null);
    expect(parseAttendees('0.5')).toBe(null);
    expect(parseAttendees('10.0')).toBe(null);
  });

  it('rejects non-numeric input', () => {
    expect(parseAttendees('abc')).toBe(null);
    expect(parseAttendees('1e3')).toBe(null);
    expect(parseAttendees('+5')).toBe(null);
  });
});
