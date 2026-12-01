import { FAILURE_LABELS } from '@/lib/explanation';
import type { ExplanationViewState } from '@/lib/explanation';
import { MOCK_MODES, isMockMode } from '@/lib/mockExplanationAdapter';
import type { MockMode } from '@/lib/mockExplanationAdapter';
import { FlaskConical, Info, Loader2, Sparkles, TriangleAlert } from 'lucide-react';

interface ExplanationPanelProps {
  state: ExplanationViewState;
  onExplain: () => void;
}

/**
 * Optional explanation, shown only after a check. It is styled and labelled differently from the
 * confirmed Available/Unavailable status and never changes it (feature contract AC5).
 */
export function ExplanationPanel({ state, onExplain }: ExplanationPanelProps) {
  const loading = state.phase === 'loading';

  return (
    <section
      aria-labelledby="explanation-heading"
      className="rounded-xl border border-dashed border-slate-300 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="explanation-heading" className="text-sm font-semibold text-slate-700">
            Optional explanation
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            For information only — it never changes the confirmed status above.
          </p>
        </div>
        <button
          type="button"
          onClick={onExplain}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-violet-300 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-700 transition-colors hover:bg-violet-100 focus:outline-none focus:ring-2 focus:ring-violet-400 disabled:cursor-wait disabled:opacity-70"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Explaining…' : 'Explain availability'}
        </button>
      </div>

      <div aria-live="polite">
        {state.phase === 'done' && state.result.kind === 'generated' && (
          <div className="mt-4 rounded-lg border border-violet-200 bg-violet-50/60 p-3" data-explanation="generated">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-700">
              <Sparkles className="h-3.5 w-3.5" /> AI-generated explanation (mock) — not the booking decision
            </p>
            <p className="mt-1.5 text-sm italic text-slate-700">{state.result.text}</p>
            <p className="mt-1.5 text-xs text-slate-500">Source: {state.result.source}</p>
          </div>
        )}
        {state.phase === 'done' && state.result.kind === 'fallback' && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3" data-explanation="fallback">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
              <TriangleAlert className="h-3.5 w-3.5" /> Explanation unavailable — showing standard message
            </p>
            <p className="mt-1.5 text-sm text-slate-700">{state.result.text}</p>
            <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
              <Info className="h-3 w-3" /> Why: {FAILURE_LABELS[state.result.failure]}.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

interface MockModeControlProps {
  mode: MockMode;
  onChange: (mode: MockMode) => void;
}

/** Demo-only control: lets a reviewer make the mock adapter succeed, time out, fail or return invalid output. */
export function MockModeControl({ mode, onChange }: MockModeControlProps) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5">
      <label htmlFor="mock-mode" className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
          <FlaskConical className="h-3 w-3" /> Demo only
        </span>
        Mock explanation adapter behaviour
      </label>
      <select
        id="mock-mode"
        value={mode}
        onChange={(e) => {
          if (isMockMode(e.target.value)) onChange(e.target.value);
        }}
        className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 sm:w-auto"
      >
        {MOCK_MODES.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>
      <p className="mt-2 text-xs text-slate-500">
        No real model is called. Affects only the optional explanation, never the availability check.
      </p>
    </div>
  );
}
