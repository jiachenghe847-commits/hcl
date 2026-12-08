# Haven Agent: start here

This file is the map. Details live in `docs/`. If chat history and this repo disagree, the repo wins.

## What this is

**Haven** is a campus mental-wellbeing app for students and staff. It has three required modules: daily mood/energy check-in, confidential counsellor booking, and SOS. The project serves two deliverables:

- the SWE203 HCI coursework (report text is written by the team, not by agents);
- the XMUM AI Agent Innovation Competition 2026.

**Haven Agent** is the AI layer. It turns a check-in plus a free-text message into a matched counselling slot. It shares with the counsellor only what the user approves, and the user can revoke any item later. All counsellor and user data is fictional. The competition forbids personal or confidential data.

Hard dates:

- SUS user testing: week of 2026-12-07
- Course submission: 2026-12-14 17:00
- Competition submission: 2026-12-16 (no edits after)
- Live final: 2026-12-20

## Status

Contracts v1 were approved on 2026-11-25. Update this list whenever a slice lands.

Done:
- `packages/safety`
- `packages/contracts`
- `apps/worker`: catalog, manual booking, cancel/revoke, counsellor view (S4–S7)
- `apps/worker/src/agent`: run lifecycle, loop, tools, confirm, rate limits, 24 h cleanup cron. Tested with a scripted fake LLM (`test/fake-llm.ts`).
- `apps/worker/src/llm/anthropic.ts`: tested against a fake Messages API only. It has **not been run against the real API yet**, because no key is configured.

- `apps/web`: every prototype screen is ported to React. Booking, sessions and revoke use the real API; check-ins stay in localStorage.

- Agent screens: assistant start (device-side crisis check and redaction), proposal with disclosure preview and per-item sharing, action trace, demo counsellor view. Locally they run on the scripted provider (D10).

- Deployed: https://haven-agent.haven-worker.workers.dev (Cloudflare account of the owner; D1 `haven`).
  - The production agent runs on DeepSeek `deepseek-flash` (wrangler var `LLM_PROVIDER`, secret `DEEPSEEK_API_KEY`; D11). It was verified live on 2026-11-26. Locally, `.dev.vars` chooses the provider.
  - Testing tip: send non-ASCII request bodies from a UTF-8 file (`curl --data-binary @file`). Git Bash argv on Windows can garble Chinese text, which makes tests look like the crisis gate failed.
  - The counsellor view is unlocked with the `DEMO_COUNSELLOR_PASSCODE` secret (set 2026-12-08; ask the team, never commit it).

Next (as of 2026-12-08; full state in `docs/HANDOFF.md`):
1. Study data: round 1 only (97 paper questionnaires); no round 2. Round-1 respondents are adding their background through a follow-up form; run `docs/sus-form/analyze.mjs` on the exports when they arrive. Never fill in or invent answers.
2. B9 (sharing lost after an agent reschedule) is won't-fix (decided 2026-12-08): don't demo reschedule-after-agent-booking; the report lists it as a known issue. B8 (live counsellor-view check) can now be run.

Deploy (from the repo root, logged in with `npx wrangler login`):
- `npm run deploy` builds `apps/web` and deploys the worker with the web build as static assets.
- When a migration is added, run `npm run db:migrate:remote -w @haven/worker` first.

## Map

```
AGENTS.md            this file (keep under ~100 lines)
docs/HANDOFF.md      handoff: current state, decisions and why, red lines, open items (read second)
CLAUDE.md            pointer to this file
docs/CONTRACTS.md    source of truth: module map, D1 schema, HTTP API, agent tools, safety invariants
docs/DECISIONS.md    dated log of decisions and why
docs/TEAM.md         setup and PR workflow for group members (humans)
docs/TASKS.md        task board: open tasks, untested gaps, owners (keep it current)
docs/SUS-FORM.md     SUS questionnaires and links, round-1 data rules and follow-up form, analyzer usage (T3)
docs/REPORT-OUTLINE.md  section-by-section outline for both course PDFs (prose is written by students)
docs/REPORT-UPDATES.md  figure → screenshot map for the course report; docs/screenshots/ (apps/web/scripts/screenshots.mjs)
docs/reference/      original single-file prototype (UI reference for the port)
apps/web/            React + Vite + TS: src/app (shell, nav, store, i18n), src/features/<feature>, src/api
apps/worker/         Cloudflare Worker: /api (Hono), D1 migrations in migrations/
packages/contracts/  zod schemas + types shared by web and worker
packages/safety/     crisis detector + redaction, pure TS
```

Dependency direction is one-way only:

- `web` → `contracts`, `safety`
- `worker` → `contracts`, `safety`
- `contracts` → zod
- `safety` → nothing

Nothing imports from `apps/*`.

## Rules

1. **Ask the owner first** before changing architecture, the D1 schema, the public HTTP API, auth, deployment, or LLM provider defaults. Record each decision in `docs/DECISIONS.md`.
2. **Keep safety invariants S1–S7** (`docs/CONTRACTS.md` §7). Each one has a named test. Never weaken an invariant to make a test pass.
3. **Side effects fail closed.** If state is not confirmed (hold expired, consent missing, budget unknown), do nothing and return an error.
4. **Organise by feature.** Use folders such as `features/booking/`. Do not create `utils/`, `helpers/` or `common/` dumping grounds.
5. **Watch file size.** A file over ~400 lines means you should check whether it still has one job.
6. **Justify abstractions.** A new layer needs a stated benefit in its doc comment or in DECISIONS.md.
7. **No secrets or real data.** Secrets go in `.dev.vars` (gitignored) or `wrangler secret`. Never add real names, IDs or case data.

## Workflow

1. Settle the contract.
2. Cut one small slice.
3. Implement it.
4. Test it.
5. Commit, one slice per commit.

Before a large change, list its blast radius (files, endpoints, tables) in the commit message. If your context gets messy, stop and hand over through this file and `docs/`.

## Verify

Run from the repo root (Node 20+, `npm install` once):

- `npm test` runs every workspace's Vitest suite.
- `npm run typecheck` runs `tsc` in every workspace.

Packages are consumed as TS source; there is no build step.

Worker only (run inside `apps/worker`):

- `npm run db:migrate:local`, then `npm run dev`, serves the API on localhost:8787.
- Local secrets live in `.dev.vars`.
- Tests run inside workerd with a fresh migrated D1 per test file. Tests within one file share storage.

Web: run the worker first, then `npm run dev` in `apps/web`. Vite serves :5173 and proxies `/api` to :8787. Tests use jsdom with a stubbed `fetch`.

When you report work, state the level you verified:

- compiles
- unit
- integration (worker + D1 local)
- deployed
- user scenario

Tests are the spec. Cover edge cases, and for every side effect ask what happens if it runs twice.

## Where to look

| Task | Start at |
|---|---|
| Change what the agent may do | `docs/CONTRACTS.md` §6, then `apps/worker/src/agent/` |
| Change booking rules | `docs/CONTRACTS.md` §3–5, then `apps/worker/src/booking/commands.ts` |
| What a counsellor can see (S4) | `apps/worker/src/booking/views.ts` → `listCounsellorBookings` |
| Crisis / SOS behaviour | `docs/CONTRACTS.md` §7, then `packages/safety/` |
| Add or change a screen | `apps/web/src/app/screens.tsx` (registry), then the feature folder |
| UI text (EN/中文) | `apps/web/src/app/i18n.ts` |
| Usability-test tasks | `apps/web/src/features/study/tasks.ts` (keep in sync with the SUS form) |
