import type { Room, Booking } from './types';

const roomBookings: Record<string, Booking[]> = {
  'newton-101': [
    { id: 'b1', roomId: 'newton-101', start: 540, end: 600, bookedBy: 'Dr. Smith', purpose: 'Physics Lecture' },
    { id: 'b2', roomId: 'newton-101', start: 780, end: 840, bookedBy: 'Prof. Lee', purpose: 'Faculty Meeting' },
  ],
  'newton-102': [],
  'turing-201': [
    { id: 'b3', roomId: 'turing-201', start: 600, end: 660, bookedBy: 'Dr. Chen', purpose: 'Algorithms Workshop' },
    { id: 'b4', roomId: 'turing-201', start: 900, end: 960, bookedBy: 'Prof. Garcia', purpose: 'Office Hours' },
  ],
  'curie-301': [
    { id: 'b5', roomId: 'curie-301', start: 480, end: 540, bookedBy: 'Dr. Patel', purpose: 'Chemistry Lab' },
  ],
  'davinci-105': [
    { id: 'b6', roomId: 'davinci-105', start: 840, end: 900, bookedBy: 'Prof. Kim', purpose: 'Design Studio' },
    { id: 'b7', roomId: 'davinci-105', start: 1020, end: 1080, bookedBy: 'Dr. Brown', purpose: 'Art History' },
  ],
};

export const rooms: Room[] = [
  { id: 'newton-101', name: 'Newton 101', building: 'Science Block', capacity: 40, equipment: ['projector', 'whiteboard'], blocked: false, bookings: roomBookings['newton-101'] },
  { id: 'newton-102', name: 'Newton 102', building: 'Science Block', capacity: 35, equipment: ['projector', 'microphone'], blocked: true, blockedReason: 'Scheduled maintenance', bookings: roomBookings['newton-102'] },
  { id: 'turing-201', name: 'Turing 201', building: 'Computing Wing', capacity: 25, equipment: ['computers', 'whiteboard'], blocked: false, bookings: roomBookings['turing-201'] },
  { id: 'curie-301', name: 'Curie 301', building: 'Lab Block', capacity: 20, equipment: ['projector'], blocked: false, bookings: roomBookings['curie-301'] },
  { id: 'davinci-105', name: 'Da Vinci 105', building: 'Arts Center', capacity: 50, equipment: ['whiteboard', 'microphone'], blocked: false, bookings: roomBookings['davinci-105'] },
];

export const bookings: Booking[] = rooms.flatMap((r) => r.bookings);
