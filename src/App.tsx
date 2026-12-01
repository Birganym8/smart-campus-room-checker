import { useState, useMemo, useEffect } from 'react';
import { Building2, Clock3, Search, CalendarClock, Users, Hourglass } from 'lucide-react';
import { rooms } from './sampleData';
import { filterRooms, parseAttendees } from './lib/roomFilters';
import { timeToMinutes, minutesToTime, getCurrentTimeMinutes, nextCurrentTime } from './lib/time';
import { checkSlot } from './lib/contract/checkSlot';
import type { CheckResult } from './lib/contract/types';
import type { ReasonCode } from './types';
import { RoomCard } from './components/RoomCard';
import { ResultPanel } from './components/ResultPanel';
import { BookingList } from './components/BookingList';
import { Timeline } from './components/Timeline';
import { ExplainPanel } from './components/ExplainPanel';

function App() {
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [startTime, setStartTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [currentTime, setCurrentTime] = useState(getCurrentTimeMinutes());
  const [result, setResult] = useState<CheckResult | null>(null);
  const [attendees, setAttendees] = useState('');
  const [requiredEquipment, setRequiredEquipment] = useState<string[]>([]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [selectedRoomId],
  );
  const equipmentOptions = useMemo(
    () => Array.from(new Set(rooms.flatMap((r) => r.equipment))).sort(),
    [],
  );
  const parsedAttendees = useMemo(() => parseAttendees(attendees), [attendees]);
  const attendeesError = attendees.trim() !== '' && parsedAttendees === null
    ? 'Enter a whole number of 1 or more'
    : null;
  const filteredRooms = useMemo(
    () => filterRooms(rooms, {
      attendees: parsedAttendees ?? undefined,
      requiredEquipment: requiredEquipment.length > 0 ? requiredEquipment : undefined,
    }),
    [parsedAttendees, requiredEquipment],
  );
  const roomBookings = useMemo(
    () => selectedRoom?.bookings ?? [],
    [selectedRoom],
  );

  const startMinutes = timeToMinutes(startTime);
  const computedEnd = startMinutes !== null ? startMinutes + durationMinutes : null;
  const computedEndTime = computedEnd !== null ? minutesToTime(computedEnd) : '';
  const effectiveDurationLabel = computedEnd !== null ? `${durationMinutes} min → ends ${computedEndTime}` : '';

  // Token used to clear the explanation when any relevant input changes.
  const explainResetToken = useMemo(
    () => `${selectedRoomId ?? ''}|${startTime}|${durationMinutes}|${result ? `${result.status}:${result.reasonCode}` : 'none'}`,
    [selectedRoomId, startTime, durationMinutes, result],
  );

  useEffect(() => {
    if (selectedRoomId && !filteredRooms.some((r) => r.id === selectedRoomId)) {
      setSelectedRoomId(null);
      setResult(null);
    }
  }, [filteredRooms, selectedRoomId]);

  const canCheck = selectedRoom !== null && startMinutes !== null;

  const handleCheck = () => {
    if (!selectedRoom) return;
    setResult(
      checkSlot({
        startTime,
        durationMinutes,
        roomBlocked: selectedRoom.blocked,
        blockedReason: selectedRoom.blockedReason,
        bookings: selectedRoom.bookings.map((b) => ({ start: b.start, end: b.end })),
        now: currentTime,
      }),
    );
  };

  // For the Explain availability feature, derive an AvailabilityResult-like
  // object from the CheckResult so the existing ExplainPanel stays compatible.
  const explainCompatible = useMemo(() => {
    if (!result) return null;
    const validationError = result.status === 'VALIDATION_ERROR';
    const reasonCodes: ReasonCode[] =
      result.reasonCode === 'AVAILABLE'
        ? []
        : result.reasonCode === 'INVALID_INPUT' || result.reasonCode === 'INVALID_DURATION' || result.reasonCode === 'PAST_TIME'
          ? ['PAST_TIME']
          : [result.reasonCode as ReasonCode];
    return {
      available: result.available,
      reasons: validationError ? [] : [result.message],
      reasonCodes,
      _validationError: validationError,
    };
  }, [result]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-emerald-50/30">
      <div className="max-w-5xl mx-auto px-4 py-8 sm:px-6 sm:py-12">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center shadow-sm flex-shrink-0">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
                Smart Campus Room Availability
              </h1>
              <p className="text-sm text-slate-500">
                Check if a campus room is free for your requested time.
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left column: selection & input */}
          <div className="space-y-6">
            {/* Filters */}
            <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                Filter Rooms
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-slate-600 mb-1.5">
                    <Users className="w-4 h-4 text-slate-400" />
                    Attendees
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={attendees}
                    onChange={(e) => {
                      setAttendees(e.target.value);
                      setResult(null);
                    }}
                    placeholder="Any"
                    className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                  {attendeesError && (
                    <p className="mt-1.5 text-xs text-rose-600">{attendeesError}</p>
                  )}
                </div>
                {equipmentOptions.length > 0 && (
                  <div>
                    <span className="block text-sm font-medium text-slate-600 mb-1.5">
                      Required equipment
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {equipmentOptions.map((item) => (
                        <label
                          key={item}
                          className={[
                            'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm capitalize cursor-pointer transition-colors',
                            requiredEquipment.includes(item)
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
                          ].join(' ')}
                        >
                          <input
                            type="checkbox"
                            checked={requiredEquipment.includes(item)}
                            onChange={(e) => {
                              setRequiredEquipment((prev) =>
                                e.target.checked
                                  ? [...prev, item]
                                  : prev.filter((x) => x !== item),
                              );
                              setResult(null);
                            }}
                            className="sr-only"
                          />
                          {item}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Room selection */}
            <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                1. Select a Room
              </h2>
              {filteredRooms.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredRooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      selected={selectedRoomId === room.id}
                      onSelect={() => {
                        setSelectedRoomId(room.id);
                        setResult(null);
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center py-8 text-sm text-slate-400 italic">
                  No rooms match your requirements
                </div>
              )}
            </section>

            {/* Time inputs */}
            <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                2. Choose a Time
              </h2>

              {/* Current time */}
              <div className="mb-4">
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-600 mb-1.5">
                  <Clock3 className="w-4 h-4 text-slate-400" />
                  Current time
                </label>
                <div className="flex items-center gap-3 flex-wrap">
                  <input
                    type="time"
                    value={minutesToTime(currentTime)}
                    onChange={(e) => {
                      setCurrentTime(nextCurrentTime(e.target.value, currentTime));
                      setResult(null);
                    }}
                    className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                  <span className="text-xs text-slate-400">Adjust to test different scenarios</span>
                </div>
              </div>

              {/* Start & Duration */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1.5">Start</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setResult(null);
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-slate-600 mb-1.5">
                    <Hourglass className="w-4 h-4 text-slate-400" />
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    step="1"
                    value={durationMinutes}
                    onChange={(e) => {
                      const v = e.target.value;
                      setDurationMinutes(v === '' ? NaN : parseInt(v, 10));
                      setResult(null);
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Duration display */}
              {effectiveDurationLabel && (
                <div className="mt-3 flex items-center gap-2 text-sm">
                  <CalendarClock className="w-4 h-4 text-slate-400" />
                  <span
                    className={[
                      'font-medium',
                      durationMinutes <= 0 || durationMinutes > 120 || (computedEnd !== null && computedEnd > 1440)
                        ? 'text-amber-600'
                        : 'text-slate-600',
                    ].join(' ')}
                  >
                    {effectiveDurationLabel}
                  </span>
                </div>
              )}

              {/* Check button */}
              <button
                onClick={handleCheck}
                disabled={!canCheck}
                className={[
                  'mt-5 w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-sm transition-all duration-200',
                  canCheck
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[.98] shadow-sm'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed',
                ].join(' ')}
              >
                <Search className="w-4 h-4" />
                Check Availability
              </button>
            </section>
          </div>

          {/* Right column: results */}
          <div className="space-y-6">
            {/* Result */}
            <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                3. Result
              </h2>
              <ResultPanel result={result} roomName={selectedRoom?.name ?? null} />
              {result && selectedRoom && startMinutes !== null && computedEnd !== null && explainCompatible && !explainCompatible._validationError && (
                <ExplainPanel
                  result={explainCompatible}
                  roomLabel={selectedRoom.name}
                  start={startTime}
                  end={computedEndTime}
                  resetToken={explainResetToken}
                />
              )}
            </section>

            {/* Timeline */}
            {selectedRoom && (
              <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                  Today's Schedule — {selectedRoom.name}
                </h2>
                <Timeline
                  bookings={roomBookings}
                  currentTime={currentTime}
                  requestedStart={result ? startMinutes : null}
                  requestedEnd={result ? computedEnd : null}
                  available={result?.available ?? false}
                />
              </section>
            )}

            {/* Existing bookings */}
            {selectedRoom && (
              <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                  Existing Bookings
                </h2>
                <BookingList bookings={roomBookings} />
                <p className="mt-3 text-xs text-slate-400">
                  Bookings are read-only — checking availability does not modify them.
                </p>
              </section>
            )}
          </div>
        </div>

        <footer className="mt-8 text-center text-xs text-slate-400">
          Fictional sample data · No real bookings are created or modified
        </footer>
      </div>
    </div>
  );
}

export default App;
