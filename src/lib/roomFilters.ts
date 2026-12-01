import type { Room, RoomFilterCriteria } from '../types';

export function parseAttendees(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === '') return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const value = parseInt(trimmed, 10);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

export function filterRooms(rooms: Room[], criteria: RoomFilterCriteria): Room[] {
  const { attendees, requiredEquipment } = criteria;
  const minCapacity = attendees && attendees > 0 ? attendees : null;
  const equipment = requiredEquipment && requiredEquipment.length > 0 ? requiredEquipment : null;

  return rooms.filter((room) => {
    if (minCapacity !== null && room.capacity < minCapacity) return false;
    if (equipment !== null && !equipment.every((item) => room.equipment.includes(item))) return false;
    return true;
  });
}
