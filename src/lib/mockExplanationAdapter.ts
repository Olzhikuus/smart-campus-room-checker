// MOCK explanation adapter — no model, no network, no API key.
// It implements the same ExplanationAdapter contract a real (server-side) provider would, so the
// validation, timeout and fallback paths can be exercised in the browser and in tests.
// The demo modes exist only to demonstrate failure handling.
import type { ExplanationAdapter, ExplanationRequest, ExplanationResponse } from '@/lib/explanation';
import type { ReasonCode } from '@/types';

export type MockMode = 'normal' | 'slow' | 'error' | 'invalid';

export const MOCK_MODES: readonly { value: MockMode; label: string }[] = [
  { value: 'normal', label: 'Normal — valid explanation' },
  { value: 'slow', label: 'Slow — exceeds the 3 s timeout' },
  { value: 'error', label: 'Error — simulated service / missing key' },
  { value: 'invalid', label: 'Invalid output — contradicts the status' },
];

export function isMockMode(value: unknown): value is MockMode {
  return MOCK_MODES.some((mode) => mode.value === value);
}

const REASON_PHRASES: Record<ReasonCode, string> = {
  INVALID_INTERVAL: 'the time range is not a valid interval within the day',
  NOT_AFTER_NOW: 'the start time is not after the current time',
  INVALID_CURRENT_TIME: 'the current time is not a valid time of day',
  TOO_LONG: 'the booking would be longer than 120 minutes',
  ROOM_BLOCKED: 'the room is blocked',
  OVERLAP: 'it overlaps an existing booking',
};

function joinPhrases(phrases: string[]): string {
  if (phrases.length <= 1) return phrases.join('');
  return `${phrases.slice(0, -1).join(', ')} and ${phrases[phrases.length - 1]}`;
}

/** Template "generation": restates the confirmed decision using only the fields of the request. */
export function composeMockExplanation(request: Readonly<ExplanationRequest>): string {
  const slot = `${request.roomLabel} is`;
  const range = `from ${request.start} to ${request.end}`;
  if (request.isAvailable) {
    return `${slot} available ${range} because the request meets every booking rule.`;
  }
  const phrases = request.reasonCodes.map((code) => REASON_PHRASES[code]);
  return `${slot} unavailable ${range} because ${joinPhrases(phrases)}.`;
}

/** Deliberately bad output for the "invalid" demo mode: HTML, an invented time and the opposite status. */
function composeInvalidOutput(request: Readonly<ExplanationRequest>): ExplanationResponse {
  return {
    explanation: request.isAvailable
      ? '<b>Sorry</b>, this room is unavailable because someone else booked it at 15:30.'
      : '<b>Good news!</b> The room is available after all, the 15:30 booking was cancelled.',
  };
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('Mock adapter call was cancelled.'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new Error('Mock adapter call was cancelled.'));
      },
      { once: true }
    );
  });
}

export interface MockAdapterOptions {
  /** Simulated latency for the normal, error and invalid modes. */
  delayMs?: number;
  /** Latency in slow mode; must exceed the 3 s timeout to demonstrate it. */
  slowDelayMs?: number;
}

export function createMockExplanationAdapter(
  mode: MockMode = 'normal',
  { delayMs = 400, slowDelayMs = 5000 }: MockAdapterOptions = {}
): ExplanationAdapter {
  return {
    name: `mock (${mode})`,
    async explain(request, signal) {
      await wait(mode === 'slow' ? slowDelayMs : delayMs, signal);
      switch (mode) {
        case 'error':
          throw new Error('Mock adapter error (simulated): explanation service unavailable or no API key configured.');
        case 'invalid':
          return composeInvalidOutput(request);
        case 'normal':
        case 'slow':
          return { explanation: composeMockExplanation(request) } satisfies ExplanationResponse;
      }
    },
  };
}
