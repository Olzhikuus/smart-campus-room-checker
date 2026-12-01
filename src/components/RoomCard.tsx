import type { Room } from '@/types';
import { minutesToLabel } from '@/types';
import { Lock, Users, MapPin, Clock } from 'lucide-react';

interface RoomCardProps {
  room: Room;
  selected: boolean;
  onSelect: () => void;
}

export function RoomCard({ room, selected, onSelect }: RoomCardProps) {
  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className={[
        'w-full text-left rounded-xl border p-4 transition-all duration-200',
        'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-sky-400',
        selected
          ? 'border-sky-500 bg-sky-50 ring-1 ring-sky-500'
          : 'border-slate-200 bg-white',
        room.blocked ? 'opacity-70' : '',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-800">{room.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5" /> {room.building}
          </p>
        </div>
        {room.blocked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            <Lock className="h-3 w-3" /> Blocked
          </span>
        )}
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" /> {room.capacity} seats
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" /> {room.bookings.length} bookings
        </span>
      </div>
    </button>
  );
}

interface BookingListProps {
  room: Room | null;
}

export function BookingList({ room }: BookingListProps) {
  if (!room) return null;

  if (room.bookings.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
        No existing bookings for this room.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {room.bookings
        .slice()
        .sort((a, b) => a.start - b.start)
        .map((b, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <span className="font-medium text-slate-700">{b.bookedBy}</span>
            <span className="tabular-nums text-slate-500">
              {minutesToLabel(b.start)} – {minutesToLabel(b.end)}
            </span>
          </div>
        ))}
    </div>
  );
}
