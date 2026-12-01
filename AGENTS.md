# AGENTS.md

Smart Campus Room Availability Checker — a local React 18 + TypeScript + Vite demo (Practice #06–#10).
Core rule engine: `checkAvailability` in `src/lib/availability.ts`. Tests: `src/lib/availability.test.ts`, `src/App.a11y.test.tsx`.
UI: `src/App.tsx`, `src/components/RoomCard.tsx`. Fictional sample data: `src/data/rooms.ts`.

## Scope (hard limits)
- One fictional room, fictional bookings only. No real people, rooms, institutions or personal data.
  [OPEN DECISION] `src/data/rooms.ts` currently defines four rooms (r1–r4). Do not add rooms; the owner decides whether to reduce them to one.
- No login/accounts, no database, no persistence, no backend, no network calls from the app.
  Do not import `@supabase/supabase-js` (listed in package.json but unused) and do not add similar packages.
- No external deployment or publishing (no Bolt "Publish", Netlify, GitHub Pages, CI/CD or hosting config). Run locally only.
- No secrets: never write keys, tokens, passwords or `.env*` contents into any file, commit, log or message.

## Acceptance contract (preserve; do not change behaviour without approval)
- AC1: 0 <= start < end <= 1440 minutes, whole minutes only, and start strictly after the current time.
- AC2: duration at most 120 minutes.
- AC3: a blocked room is never available.
- AC4: overlap with an existing booking is rejected; touching endpoints are allowed.
- AC5: the decision is clear (`available` + `reasons`) and the stored booking data is never modified by a check.
- AC6: availability feedback is clear and the page is usable on desktop and mobile.
  [The number AC6 is not defined anywhere in the repository; this wording is inferred from the course slide "Acceptance contract to preserve" — owner to confirm.]

## Commands (all local; the only network use is `npm install`/`npm ci`)
- `npm test` — Vitest, one run. Do NOT start `vitest --ui` or the API server (open Vitest advisory in the dev tooling).
- `npm run lint`, `npm run typecheck`, `npm run build` — `build` does not type-check, so always run `typecheck` as well.
- `npm run dev` / `npm run preview` — local servers, localhost only.
- Do NOT run `npm audit fix --force` (installs Vitest 4, a breaking change, and needs Vite 6).

## Before proposing acceptance
1. Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build` and quote the real result lines. If a command was not run, say so.
2. Never delete, skip or weaken a test to get a green run. A new rule needs a test that fails first and passes after the change.
3. Keep the diff minimal and inside the task; list the files you touched.

## Forbidden actions
- `git push`, force-push, `git reset --hard`, `git clean`, deleting branches, or `rm -rf` outside the project folder.
- Adding or upgrading dependencies without approval; editing `.bolt/`, `.claude/`, this file or the AC list without approval.
- Claiming that something passed, was verified or was deployed without a recorded command output.

## Review gates
- Work on an isolated branch/worktree. A human reads the diff and the test output before anything is merged.
- If this file conflicts with `.bolt/prompt` (for example "worthy for production"), this file wins.
