import { useMemo, useRef, useState } from 'react';
import { SAMPLE_ROOMS } from '@/data/rooms';
import { checkAvailability } from '@/lib/availability';
import { buildExplanationRequest, requestExplanation } from '@/lib/explanation';
import type { ExplanationRequest, ExplanationViewState } from '@/lib/explanation';
import { createMockExplanationAdapter } from '@/lib/mockExplanationAdapter';
import type { MockMode } from '@/lib/mockExplanationAdapter';
import { minutesToLabel, labelToMinutes } from '@/types';
import type { Decision } from '@/types';
import { RoomCard, BookingList } from '@/components/RoomCard';
import { ExplanationPanel, MockModeControl } from '@/components/ExplanationPanel';
import { CheckCircle2, XCircle, CalendarClock, Search } from 'lucide-react';

const DEFAULT_CURRENT_TIME = 600; // 10:00

export default function App() {
  const [rooms] = useState(SAMPLE_ROOMS);
  const [selectedId, setSelectedId] = useState(SAMPLE_ROOMS[0].id);
  const [currentTime, setCurrentTime] = useState(DEFAULT_CURRENT_TIME);
  const [startLabel, setStartLabel] = useState('11:00');
  const [endLabel, setEndLabel] = useState('12:00');
  const [decision, setDecision] = useState<Decision | null>(null);
  // Optional explanation (Practice #11). The request is captured at check time from the checker's result.
  const [explanationRequest, setExplanationRequest] = useState<ExplanationRequest | null>(null);
  const [explanation, setExplanation] = useState<ExplanationViewState>({ phase: 'idle' });
  const [mockMode, setMockMode] = useState<MockMode>('normal');
  // Incremented whenever the explanation becomes stale, so late answers are ignored.
  const explanationSeq = useRef(0);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedId) ?? null,
    [rooms, selectedId]
  );

  function clearExplanation() {
    explanationSeq.current += 1;
    setExplanation({ phase: 'idle' });
  }

  function resetDecision() {
    setDecision(null);
    setExplanationRequest(null);
    clearExplanation();
  }

  function showDecision(next: Decision, start: string, end: string) {
    if (!selectedRoom) return;
    setDecision(next);
    setExplanationRequest(buildExplanationRequest(selectedRoom.name, start, end, next));
    clearExplanation();
  }

  function handleCheck() {
    if (!selectedRoom) return;
    const start = labelToMinutes(startLabel);
    let end = labelToMinutes(endLabel);
    if (start === null || end === null) {
      // The raw labels are kept, so input validation rejects an explanation request for them (AC3).
      showDecision(
        {
          available: false,
          reasons: ['Please enter valid times in HH:MM format.'],
          reasonCodes: ['INVALID_INTERVAL'],
        },
        startLabel,
        endLabel
      );
      return;
    }
    // "00:00" entered as an end time means end-of-day (24:00 = 1440)
    // when the start is later in the day, per AC1: 0 ≤ start < end ≤ 1440.
    if (end === 0 && start > 0) {
      end = 1440;
    }
    showDecision(
      checkAvailability(selectedRoom, start, end, currentTime),
      minutesToLabel(start),
      minutesToLabel(end)
    );
  }

  async function handleExplain() {
    if (!decision || !explanationRequest) return;
    const seq = ++explanationSeq.current;
    setExplanation({ phase: 'loading' });
    // The confirmed decision is passed only for consistency checks and the fallback text; it is never changed.
    const result = await requestExplanation(
      createMockExplanationAdapter(mockMode),
      explanationRequest,
      decision.available
    );
    if (seq === explanationSeq.current) setExplanation({ phase: 'done', result });
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-600 text-white">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 sm:text-xl">
                Smart Campus Room Availability Checker
              </h1>
              <p className="text-sm text-slate-500">
                Check whether a campus room is free for your requested time slot.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Room list */}
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Rooms
            </h2>
            <div className="space-y-3">
              {rooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  selected={room.id === selectedId}
                  onSelect={() => {
                    setSelectedId(room.id);
                    resetDecision();
                  }}
                />
              ))}
            </div>
          </section>

          {/* Detail / form */}
          <section className="space-y-6">
            {/* Current time control */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <label htmlFor="current-time" className="block text-sm font-medium text-slate-700">
                Current time (for testing)
              </label>
              <div className="mt-3 flex items-center gap-3">
                <input
                  id="current-time"
                  type="time"
                  value={minutesToLabel(currentTime)}
                  onChange={(e) => {
                    const v = labelToMinutes(e.target.value);
                    if (v !== null) {
                      setCurrentTime(v);
                      resetDecision();
                    }
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <span className="text-sm text-slate-400">
                  Bookings must start after this time.
                </span>
              </div>
            </div>

            {/* Demo-only control for the mock explanation adapter (Practice #11) */}
            <MockModeControl
              mode={mockMode}
              onChange={(mode) => {
                setMockMode(mode);
                clearExplanation();
              }}
            />

            {/* Booking form */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <h2 className="text-base font-semibold text-slate-800">
                {selectedRoom?.name ?? 'Select a room'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Enter your desired start and end time to check availability.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="start-time" className="block text-sm font-medium text-slate-600">
                    Start time
                  </label>
                  <input
                    id="start-time"
                    type="time"
                    value={startLabel}
                    onChange={(e) => {
                      setStartLabel(e.target.value);
                      resetDecision();
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label htmlFor="end-time" className="block text-sm font-medium text-slate-600">
                    End time
                  </label>
                  <input
                    id="end-time"
                    type="time"
                    value={endLabel}
                    onChange={(e) => {
                      setEndLabel(e.target.value);
                      resetDecision();
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <button
                onClick={handleCheck}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                <Search className="h-4 w-4" /> Check Availability
              </button>
            </div>

            {/* Decision — the live region is always in the DOM so that screen readers announce the result */}
            <div role="status" aria-live="polite" className="!mt-0">
            {decision && (
              <div
                className={[
                  'mt-6 rounded-xl border p-4 sm:p-5 transition-all',
                  decision.available
                    ? 'border-emerald-300 bg-emerald-50'
                    : 'border-red-300 bg-red-50',
                ].join(' ')}
              >
                <div className="flex items-center gap-2">
                  {decision.available ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                  <h3
                    className={[
                      'text-base font-bold',
                      decision.available ? 'text-emerald-700' : 'text-red-700',
                    ].join(' ')}
                  >
                    {decision.available ? 'Available' : 'Unavailable'}
                  </h3>
                </div>
                {!decision.available && decision.reasons.length > 0 && (
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-red-700">
                    {decision.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
                {decision.available && (
                  <p className="mt-2 text-sm text-emerald-700">
                    {startLabel}–{endLabel} is open. No conflicts detected.
                  </p>
                )}
              </div>
            )}
            </div>

            {/* Optional explanation — separate from the confirmed status above, appears only after a check */}
            {decision && <ExplanationPanel state={explanation} onExplain={handleExplain} />}

            {/* Existing bookings */}
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Existing bookings
              </h2>
              <BookingList room={selectedRoom} />
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        Fictional sample data — no real bookings are stored or modified.
      </footer>
    </div>
  );
}
