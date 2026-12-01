// Practice #12 — decision panel (presentation only). Shows status, reasonCode and the exact contract message.
// The live region is always rendered, so screen readers announce each new decision (AC5, AC6).
import type { CheckResult, Status } from './types';

const STATUS_STYLE: Record<Status, string> = {
  AVAILABLE: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  UNAVAILABLE: 'border-rose-300 bg-rose-50 text-rose-900',
  INVALID_INPUT: 'border-amber-300 bg-amber-50 text-amber-900',
};

const STATUS_TEXT: Record<Status, string> = {
  AVAILABLE: 'Available',
  UNAVAILABLE: 'Unavailable',
  INVALID_INPUT: 'Invalid input',
};

export function DecisionPanel({ result }: { result: CheckResult | null }) {
  return (
    <section aria-labelledby="p12-decision-heading" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 id="p12-decision-heading" className="text-base font-semibold text-slate-800">
        Decision
      </h2>
      <div id="p12-decision" role="status" aria-live="polite" aria-atomic="true" className="mt-3">
        {result === null ? (
          <p className="text-sm text-slate-500">No check yet. Fill in the form and press Check.</p>
        ) : (
          <div className={`rounded-lg border p-3 sm:p-4 ${STATUS_STYLE[result.status]}`}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="font-medium">Status</dt>
              <dd data-testid="p12-status">
                <strong>{result.status}</strong> <span className="sr-only">({STATUS_TEXT[result.status]})</span>
              </dd>
              <dt className="font-medium">Reason code</dt>
              <dd>
                <code data-testid="p12-reason" className="break-all">
                  {result.reasonCode}
                </code>
              </dd>
            </dl>
            <p data-testid="p12-message" className="mt-2 text-base font-semibold">
              {result.message}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
