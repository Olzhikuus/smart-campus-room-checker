// Practice #10, risk RK-B: the form must be usable with assistive technology and the decision must be announced.
// Renders the real <App /> to static markup on the server side (react-dom is already a dependency; no jsdom needed)
// and checks the markup of the initial screen. Run: npm test
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '@/App';

const html = renderToStaticMarkup(<App />);

function tags(name: string): string[] {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];
}
const attr = (tag: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

describe('RK-B — accessible form and announced decision', () => {
  const timeInputs = tags('input').filter((t) => attr(t, 'type') === 'time');

  it('B1 — the three time inputs (current time, start, end) are rendered', () => {
    expect(timeInputs).toHaveLength(3);
  });

  it('B2 — every time input has an id and a <label for> pointing at it', () => {
    const labelTargets = tags('label').map((t) => attr(t, 'for'));
    for (const input of timeInputs) {
      const id = attr(input, 'id');
      expect(id, `input without id: ${input}`).toBeTruthy();
      expect(labelTargets).toContain(id);
    }
  });

  it('B3 — a polite live region for the decision exists before any check is made', () => {
    const regions = tags('div').filter((t) => attr(t, 'role') === 'status' && attr(t, 'aria-live') === 'polite');
    expect(regions).toHaveLength(1);
  });

  it('B4 — the four room buttons expose their selected state with aria-pressed (exactly one is true)', () => {
    const pressed = tags('button').map((t) => attr(t, 'aria-pressed')).filter((v) => v !== undefined);
    expect(pressed).toHaveLength(4);
    expect(pressed.filter((v) => v === 'true')).toHaveLength(1);
  });
});
