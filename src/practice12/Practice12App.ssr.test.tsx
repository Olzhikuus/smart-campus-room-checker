// Practice #12 — server-side markup tests for the UI (same approach as src/App.a11y.test.tsx: no jsdom).
// They check labels, the live region, the read-only bookings list and the decision panel text.
// They cannot check real layout at 1440 px / 375 px or a screen reader's behaviour; see the report's limitations.
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Practice12App from './Practice12App';
import { DecisionPanel } from './DecisionPanel';
import { checkRequest } from './availability';
import { BOOKINGS } from './bookings';

const html = renderToStaticMarkup(<Practice12App />);

function tags(source: string, name: string): string[] {
  return source.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];
}
const attr = (tag: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const byId = (id: string) => tags(html, 'input').find((t) => attr(t, 'id') === id) ?? '';

describe('Practice #12 UI — initial markup', () => {
  it('renders the three text inputs and the room-status checkbox, each with a <label for>', () => {
    const inputs = tags(html, 'input');
    expect(inputs.map((t) => attr(t, 'id'))).toEqual(['p12-start', 'p12-duration', 'p12-current', 'p12-blocked']);
    const labelTargets = tags(html, 'label').map((t) => attr(t, 'for'));
    for (const input of inputs) expect(labelTargets).toContain(attr(input, 'id'));
  });

  it('uses the contract defaults: current time 08:00, room not blocked, empty start and duration', () => {
    expect(attr(byId('p12-current'), 'value')).toBe('08:00');
    expect(byId('p12-blocked')).not.toMatch(/\schecked/);
    expect(attr(byId('p12-start'), 'value')).toBe('');
    expect(attr(byId('p12-duration'), 'value')).toBe('');
  });

  it('has a Check submit button', () => {
    expect(html).toMatch(/<button type="submit"[^>]*>Check<\/button>/);
  });

  it('has exactly one polite, atomic live region for the decision before any check', () => {
    const regions = tags(html, 'div').filter((t) => attr(t, 'role') === 'status');
    expect(regions).toHaveLength(1);
    expect(attr(regions[0], 'aria-live')).toBe('polite');
    expect(attr(regions[0], 'aria-atomic')).toBe('true');
    expect(html).toContain('No check yet.');
  });

  it('lists the two fictional bookings read-only (table rows, no inputs or buttons for them)', () => {
    const body = /<tbody>([\s\S]*?)<\/tbody>/.exec(html)?.[1] ?? '';
    expect(tags(body, 'tr')).toHaveLength(2);
    for (const b of BOOKINGS) {
      for (const cell of [b.id, b.start, b.end, b.label]) expect(body).toContain(`>${cell}</td>`);
    }
    expect(body).not.toMatch(/<(input|button|select|textarea)\b/);
  });

  it('keeps the Practice #11 app reachable through a #v11 link', () => {
    expect(html).toContain('href="#v11"');
  });

  it('responsive proxy: full-width inputs, one column on small screens, two columns from lg', () => {
    // Weak check of class names only; it does not render at 375 px or 1440 px.
    for (const id of ['p12-start', 'p12-duration', 'p12-current']) expect(attr(byId(id), 'class')).toContain('w-full');
    expect(html).toContain('lg:grid-cols-2');
    expect(html).not.toMatch(/style="[^"]*width:/);
  });
});

describe('Practice #12 UI — decision panel', () => {
  const cases = [
    { startTime: '10:30', durationMinutes: '60', roomBlocked: false },
    { startTime: '09:30', durationMinutes: '60', roomBlocked: false },
    { startTime: '10:30', durationMinutes: '60', roomBlocked: true },
    { startTime: '10:30', durationMinutes: '0', roomBlocked: false },
  ];

  for (const c of cases) {
    const result = checkRequest({ ...c, currentTime: '08:00' });
    it(`shows status, reason code and the exact message for ${result.reasonCode}`, () => {
      const panel = renderToStaticMarkup(<DecisionPanel result={result} />);
      expect(panel).toMatch(new RegExp(`data-testid="p12-status"><strong>${result.status}</strong>`));
      expect(panel).toContain(`>${result.reasonCode}</code>`);
      expect(panel).toContain(`>${result.message}</p>`);
      expect(tags(panel, 'div').filter((t) => attr(t, 'role') === 'status')).toHaveLength(1);
    });
  }

  it('T2 message is rendered with the en dashes from the contract', () => {
    const panel = renderToStaticMarkup(
      <DecisionPanel result={checkRequest({ startTime: '09:30', durationMinutes: '60', roomBlocked: false, currentTime: '08:00' })} />
    );
    expect(panel).toContain('Unavailable: 09:30–10:30 overlaps an existing booking (09:00–10:00).');
  });
});
