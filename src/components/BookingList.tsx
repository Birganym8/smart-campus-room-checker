import { Calendar } from 'lucide-react';
import type { Booking } from '../types';
import { minutesToTime } from '../lib/time';

interface BookingListProps {
  bookings: Booking[];
}

export function BookingList({ bookings }: BookingListProps) {
  if (bookings.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-400 italic">
        <Calendar className="w-4 h-4" />
        No existing bookings for this room.
      </div>
    );
  }

  const sorted = [...bookings].sort((a, b) => a.start - b.start);

  return (
    <div className="space-y-2">
      {sorted.map((booking) => (
        <div
          key={booking.id}
          className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
        >
          <div className="flex-shrink-0 w-28 text-sm font-semibold text-slate-700 tabular-nums">
            {minutesToTime(booking.start)} – {minutesToTime(booking.end)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-600 truncate">{booking.purpose}</p>
            <p className="text-xs text-slate-400">{booking.bookedBy}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
