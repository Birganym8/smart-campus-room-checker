export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  equipment: string[];
  blocked: boolean;
  blockedReason?: string;
  bookings: Booking[];
}

export interface RoomFilterCriteria {
  attendees?: number;
  requiredEquipment?: string[];
}

export interface Booking {
  id: string;
  roomId: string;
  start: number;
  end: number;
  bookedBy: string;
  purpose: string;
}

export type ReasonCode = 'INVALID_TIME' | 'PAST_TIME' | 'TOO_LONG' | 'BLOCKED' | 'OVERLAP';

export interface AvailabilityResult {
  available: boolean;
  reasons: string[];
  reasonCodes: ReasonCode[];
}
