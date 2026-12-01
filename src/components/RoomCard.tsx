import { MapPin, Users, Ban, Check } from 'lucide-react';
import type { Room } from '../types';

interface RoomCardProps {
  room: Room;
  selected: boolean;
  onSelect: () => void;
}

export function RoomCard({ room, selected, onSelect }: RoomCardProps) {
  const isBlocked = room.blocked;

  return (
    <button
      onClick={onSelect}
      className={[
        'relative w-full text-left rounded-xl border-2 p-4 transition-all duration-200',
        selected
          ? isBlocked
            ? 'border-rose-400 bg-rose-50 shadow-sm'
            : 'border-emerald-500 bg-emerald-50 shadow-sm'
          : isBlocked
            ? 'border-rose-200 bg-rose-50/40 hover:border-rose-300 hover:shadow-sm'
            : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-800 truncate">{room.name}</h3>
            {isBlocked && <Ban className="w-4 h-4 text-rose-500 flex-shrink-0" />}
          </div>
          <div className="flex items-center gap-1 mt-1 text-sm text-slate-500">
            <MapPin className="w-3.5 h-3.5" />
            <span>{room.building}</span>
          </div>
          <div className="flex items-center gap-1 mt-0.5 text-sm text-slate-500">
            <Users className="w-3.5 h-3.5" />
            <span>{room.capacity} seats</span>
          </div>
          {room.equipment.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {room.equipment.map((item) => (
                <span
                  key={item}
                  className="text-[10px] rounded bg-slate-100 text-slate-500 px-1.5 py-0.5 capitalize"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
        {selected && (
          <div
            className={[
              'flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center',
              isBlocked ? 'bg-rose-500' : 'bg-emerald-500',
            ].join(' ')}
          >
            <Check className="w-4 h-4 text-white" />
          </div>
        )}
      </div>
      {isBlocked && room.blockedReason && (
        <p className="mt-2 text-xs font-medium text-rose-600">{room.blockedReason}</p>
      )}
    </button>
  );
}
