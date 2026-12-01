# Smart Campus Room Availability Checker

A small React 18 + TypeScript + Vite app (KBTU AI-Driven Software Engineering practices #06–#13).
It checks whether the fictional **Room 204** is free for a requested start time and duration.
All data is fictional (two bookings without names). No login, backend, database, secrets or network calls.

## Requirements
- Node.js 20 or newer, npm

## Setup and run
```bash
npm ci                 # install exact dependency versions from package-lock.json
npm run dev            # http://localhost:5173  (Practice #11 view at /#v11)
npm run build && npm run preview   # production build, http://localhost:4173
```

## Tests and checks
```bash
npm test               # Vitest, all unit/contract tests (one run)
npm run lint           # ESLint
npm run typecheck      # TypeScript (build does not type-check)
```

## Acceptance criteria (shared contract)
- AC1: start time is in the future.
- AC2: duration is > 0 and ≤ 120 minutes.
- AC3: overlapping bookings are unavailable (touching intervals are fine).
- AC4: a blocked room is unavailable.
- AC5: the result is clear; bookings remain unchanged.
- AC6: invalid inputs show understandable feedback.

Rules: `src/practice12/validation.ts` (input checks) and `src/practice12/availability.ts` (decision);
messages: `src/practice12/messages.ts`; UI: `src/practice12/Practice12App.tsx`. Agent rules: `AGENTS.md`.

## Workflow (Practice #13)
Issue → branch (`fix/...`) → commits referencing the issue → pull request → human review → tests green → merge.
Direct pushes to `main` are not allowed; `main` is protected and needs an approving review.
