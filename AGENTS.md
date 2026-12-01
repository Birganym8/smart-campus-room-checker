# AGENTS.md

Guidance for agents and contributors working on this repository.

## Project

Smart Campus Room Availability — a read-only web app that lets a student check whether a campus room is free for a requested time slot. An optional "Explain availability" feature produces a short, validated, plain-language explanation of the deterministic availability result using a mock LLM adapter.

## Constraints

- Preserve the booking rules and acceptance criteria **AC1–AC6** implemented in `src/lib/bookingRules.ts` and tested in `src/lib/bookingRules.test.ts`.
  - AC1: interval validity (00:00–24:00, start before end) and start strictly after the current time.
  - AC2: maximum booking duration of 120 minutes.
  - AC3: blocked rooms are rejected with the reason shown.
  - AC4: overlap with existing bookings is rejected; exact boundary touch is allowed.
  - AC5: the decision is returned without changing booking data.
  - AC6: the deterministic checker remains authoritative.
- `checkAvailability` is the single source of truth for availability. The LLM (mock) never decides availability and never mutates bookings.
- No backend, no login, no database, no booking creation. **Do not use Supabase** for this project.
- No secrets, no external API calls, no real LLM, no network calls, no new dependencies.
- No deployments. This is a local-only front-end app.
- LLM output is untrusted: it is validated against the supplied facts and rejected if it contradicts the status or invents details. Rejected output falls back to a deterministic explanation.
- `sampleData.ts` must not be changed.
- Styling must not be redesigned; UI changes are limited to the explain feature.

## Engineering rules

- Pure TypeScript for all explain logic under `src/lib/explain/`. No DOM, no React, no I/O inside the library modules.
- The explain adapter is mock-only (`createMockAdapter`). Do not add a real adapter or fetch calls.
- Inputs and outputs of the adapter are validated (`validateExplainInput`, `validateExplanation`).
- `explainAvailability` never mutates its input.
- Additive only: `AvailabilityResult.reasonCodes` is parallel to `reasons`; do not change which reasons are produced or how `available` is computed.
- Tests use Vitest. Use fake timers for timeout-related tests.
- Keep files cohesive and small. Do not introduce abstractions without at least two call sites.

## Verification

Before declaring a task complete, all four must pass with no errors:

```
npm test
npm run typecheck
npm run lint
npm run build
```
