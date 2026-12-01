// Practice #11 — AC5: the generated explanation is visually and textually distinct from the confirmed status.
// Static server-side rendering only (no jsdom), same approach as App.a11y.test.tsx.
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '@/App';
import { ExplanationPanel, MockModeControl } from '@/components/ExplanationPanel';
import { fallbackText } from '@/lib/explanation';
import type { ExplanationViewState } from '@/lib/explanation';

const noop = () => {};
const render = (state: ExplanationViewState) => renderToStaticMarkup(<ExplanationPanel state={state} onExplain={noop} />);

describe('ExplanationPanel (AC5)', () => {
  it('X1 — the initial page has no "Explain availability" button (it appears only after a check)', () => {
    expect(renderToStaticMarkup(<App />)).not.toContain('Explain availability');
  });

  it('X2 — idle state shows the button and says it never changes the confirmed status', () => {
    const html = render({ phase: 'idle' });
    expect(html).toContain('Explain availability');
    expect(html).toMatch(/never changes the confirmed status/);
    expect(html).not.toMatch(/data-explanation=/);
  });

  it('X3 — loading state disables the button', () => {
    expect(render({ phase: 'loading' })).toMatch(/<button[^>]*disabled=""[^>]*>/);
  });

  it('X4 — a generated explanation is labelled as AI-generated and not as a booking decision', () => {
    const html = render({
      phase: 'done',
      result: { kind: 'generated', text: 'Aurora Hall is unavailable from 12:30 to 13:30.', source: 'mock (normal)' },
    });
    expect(html).toContain('data-explanation="generated"');
    expect(html).toContain('AI-generated explanation (mock) — not the booking decision');
    // The confirmed status uses an <h3> "Available"/"Unavailable" heading; the explanation box never does.
    expect(html).not.toMatch(/<h3[^>]*>\s*(Available|Unavailable)\s*<\/h3>/);
  });

  it('X5 — a fallback is labelled "Explanation unavailable — showing standard message" with the reason', () => {
    const html = render({
      phase: 'done',
      result: { kind: 'fallback', text: fallbackText(false), failure: 'timeout', detail: 'No answer within 3000 ms.' },
    });
    expect(html).toContain('data-explanation="fallback"');
    expect(html).toContain('Explanation unavailable — showing standard message');
    expect(html).toContain(fallbackText(false));
    expect(html).toContain('no answer within 3 seconds');
    expect(html).not.toContain('AI-generated');
  });

  it('X6 — the demo control is labelled "Demo only" and offers the four mock modes', () => {
    const html = renderToStaticMarkup(<MockModeControl mode="normal" onChange={noop} />);
    expect(html).toMatch(/<label for="mock-mode"[^>]*>.*Demo only/);
    expect(html.match(/<option /g)).toHaveLength(4);
    expect(renderToStaticMarkup(<App />)).toContain('id="mock-mode"');
  });
});
