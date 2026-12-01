// Practice #12 — Smart Campus availability checker UI (presentation only).
// All rules live in validation.ts / availability.ts; this component keeps form strings in state and shows the result.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { safeCheck } from './availability';
import { BOOKINGS, DEFAULT_CURRENT_TIME, ROOM_NAME } from './bookings';
import { DecisionPanel } from './DecisionPanel';
import type { CheckResult, ContractReasonCode } from './types';

type Field = 'start' | 'duration' | 'current';

/** Which input the reason code points at (for aria-invalid only; it does not change the decision). */
const FIELD_FOR_CODE: Partial<Record<ContractReasonCode, Field>> = {
  INVALID_CURRENT_TIME: 'current',
  INVALID_START_TIME: 'start',
  START_NOT_IN_FUTURE: 'start',
  INVALID_DURATION: 'duration',
  ENDS_AFTER_MIDNIGHT: 'duration',
};

const inputClass =
  'mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-800 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500 aria-[invalid=true]:border-rose-500';

export default function Practice12App() {
  const [startTime, setStartTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [roomBlocked, setRoomBlocked] = useState(false);
  const [currentTime, setCurrentTime] = useState(DEFAULT_CURRENT_TIME);
  const [result, setResult] = useState<CheckResult | null>(null);

  const invalidField = result ? FIELD_FOR_CODE[result.reasonCode] : undefined;

  function change(setter: (v: string) => void) {
    return (value: string) => {
      setter(value);
      setResult(null); // an old decision must not be shown for new inputs
    };
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResult(safeCheck({ startTime, durationMinutes, roomBlocked, currentTime }, BOOKINGS));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <h1 className="text-lg font-bold sm:text-xl">Smart Campus — room availability (Practice #12)</h1>
          <p className="mt-1 text-sm text-slate-600">
            {ROOM_NAME}. Fictional data only; nothing is saved and no booking is changed.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSubmit}
            noValidate
            aria-labelledby="p12-form-heading"
            className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
          >
            <h2 id="p12-form-heading" className="text-base font-semibold">
              Check a time slot
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p12-start" className="block text-sm font-medium text-slate-700">
                  Start time (HH:MM)
                </label>
                <input
                  id="p12-start"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  placeholder="10:30"
                  value={startTime}
                  aria-invalid={invalidField === 'start'}
                  aria-describedby="p12-start-hint"
                  onChange={(e) => change(setStartTime)(e.target.value)}
                  className={inputClass}
                />
                <p id="p12-start-hint" className="mt-1 text-xs text-slate-500">
                  00:00–23:59, later than the current time.
                </p>
              </div>

              <div>
                <label htmlFor="p12-duration" className="block text-sm font-medium text-slate-700">
                  Duration (minutes)
                </label>
                <input
                  id="p12-duration"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="60"
                  value={durationMinutes}
                  aria-invalid={invalidField === 'duration'}
                  aria-describedby="p12-duration-hint"
                  onChange={(e) => change(setDurationMinutes)(e.target.value)}
                  className={inputClass}
                />
                <p id="p12-duration-hint" className="mt-1 text-xs text-slate-500">
                  Whole number from 1 to 120; must end by 24:00.
                </p>
              </div>

              <div>
                <label htmlFor="p12-current" className="block text-sm font-medium text-slate-700">
                  Current time (demo clock, HH:MM)
                </label>
                <input
                  id="p12-current"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  value={currentTime}
                  aria-invalid={invalidField === 'current'}
                  aria-describedby="p12-current-hint"
                  onChange={(e) => change(setCurrentTime)(e.target.value)}
                  className={inputClass}
                />
                <p id="p12-current-hint" className="mt-1 text-xs text-slate-500">
                  Demo only. A real system would use the server clock.
                </p>
              </div>

              <div className="flex items-start gap-3 sm:pt-7">
                <input
                  id="p12-blocked"
                  type="checkbox"
                  checked={roomBlocked}
                  onChange={(e) => {
                    setRoomBlocked(e.target.checked);
                    setResult(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-400 text-sky-600 focus:ring-2 focus:ring-sky-500"
                />
                <label htmlFor="p12-blocked" className="text-sm font-medium text-slate-700">
                  Room 204 is blocked for maintenance
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="mt-5 w-full rounded-lg bg-sky-700 px-4 py-2.5 text-base font-semibold text-white hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 sm:w-auto"
            >
              Check
            </button>
          </form>

          <div className="space-y-6">
            <DecisionPanel result={result} />

            <section aria-labelledby="p12-bookings-heading" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <h2 id="p12-bookings-heading" className="text-base font-semibold">
                Existing bookings (read-only)
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Fixed fictional bookings of Room 204; a check never changes them.</caption>
                  <thead className="text-slate-500">
                    <tr>
                      <th scope="col" className="py-1 pr-3 font-medium">ID</th>
                      <th scope="col" className="py-1 pr-3 font-medium">Start</th>
                      <th scope="col" className="py-1 pr-3 font-medium">End</th>
                      <th scope="col" className="py-1 font-medium">Label</th>
                    </tr>
                  </thead>
                  <tbody>
                    {BOOKINGS.map((b) => (
                      <tr key={b.id} className="border-t border-slate-100">
                        <td className="py-1.5 pr-3 font-mono">{b.id}</td>
                        <td className="py-1.5 pr-3 font-mono">{b.start}</td>
                        <td className="py-1.5 pr-3 font-mono">{b.end}</td>
                        <td className="py-1.5">{b.label}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <p className="text-sm text-slate-600">
              <a href="#v11" className="text-sky-700 underline hover:text-sky-900">
                Open the Practice #11 version
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
