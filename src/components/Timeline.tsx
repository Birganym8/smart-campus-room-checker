import type { Booking } from '../types';
import { minutesToTime } from '../lib/time';
import { MINUTES_PER_DAY } from '../lib/bookingRules';

interface TimelineProps {
  bookings: Booking[];
  currentTime: number;
  requestedStart: number | null;
  requestedEnd: number | null;
  available: boolean;
}

const HOURS = [0, 4, 8, 12, 16, 20, 24];

export function Timeline({
  bookings,
  currentTime,
  requestedStart,
  requestedEnd,
  available,
}: TimelineProps) {
  const showRequested =
    requestedStart !== null &&
    requestedEnd !== null &&
    requestedStart < requestedEnd &&
    requestedStart >= 0 &&
    requestedEnd <= MINUTES_PER_DAY;

  return (
    <div>
      <div className="relative h-14 rounded-lg bg-slate-100 overflow-hidden border border-slate-200">
        {HOURS.map((h) => (
          <div
            key={h}
            className="absolute top-0 bottom-0 w-px bg-slate-200"
            style={{ left: `${(h / 24) * 100}%` }}
          />
        ))}

        {bookings.map((b) => (
          <div
            key={b.id}
            className="absolute top-1 bottom-1 rounded bg-emerald-300/70 border border-emerald-400/50"
            style={{
              left: `${(b.start / MINUTES_PER_DAY) * 100}%`,
              width: `${((b.end - b.start) / MINUTES_PER_DAY) * 100}%`,
            }}
            title={`${minutesToTime(b.start)}–${minutesToTime(b.end)}: ${b.purpose}`}
          />
        ))}

        {showRequested && (
          <div
            className={[
              'absolute top-1 bottom-1 rounded border-2',
              available
                ? 'bg-sky-300/40 border-sky-500'
                : 'bg-rose-300/40 border-rose-500',
            ].join(' ')}
            style={{
              left: `${(requestedStart! / MINUTES_PER_DAY) * 100}%`,
              width: `${((requestedEnd! - requestedStart!) / MINUTES_PER_DAY) * 100}%`,
            }}
            title={`Requested: ${minutesToTime(requestedStart!)}–${minutesToTime(requestedEnd!)}`}
          />
        )}

        {currentTime >= 0 && currentTime <= MINUTES_PER_DAY && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10"
            style={{ left: `${(currentTime / MINUTES_PER_DAY) * 100}%` }}
          >
            <div className="absolute -top-0.5 -left-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
          </div>
        )}
      </div>

      <div className="relative mt-1 h-4 text-[10px] text-slate-400">
        {HOURS.map((h) => (
          <span
            key={h}
            className={[
              'absolute tabular-nums',
              h === 0
                ? 'translate-x-0'
                : h === 24
                  ? '-translate-x-full'
                  : '-translate-x-1/2',
            ].join(' ')}
            style={{ left: `${(h / 24) * 100}%` }}
          >
            {String(h).padStart(2, '0')}:00
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-300/70 border border-emerald-400/50" />
          Existing
        </span>
        {showRequested && (
          <span className="flex items-center gap-1.5">
            <span
              className={[
                'w-3 h-3 rounded border-2',
                available ? 'bg-sky-300/40 border-sky-500' : 'bg-rose-300/40 border-rose-500',
              ].join(' ')}
            />
            Requested
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-rose-500" />
          Now
        </span>
      </div>
    </div>
  );
}
