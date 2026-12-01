# Smart Campus Room Availability

A small front-end app that lets a student check whether a campus room is free for a requested time slot. It is intentionally read-only: no real bookings are created or modified.

## Setup

Requirements: Node.js 18+ and npm. All rooms and bookings are fictional (`src/sampleData.ts`).

```bash
git clone https://github.com/Birganym8/smart-campus-room-checker.git
cd smart-campus-room-checker
npm install
npm run dev      # start the app locally
npm test         # run the Vitest test suite
```

## Optional "Explain availability" feature

After the deterministic checker reports a result, the student can request a short, plain-language explanation of that result. The explanation is produced by a **mock** LLM adapter (no network calls, no API keys, no real model) and is always validated before display. The availability decision itself is never produced or changed by the LLM.

### Flow

```
student input (room, start, end)
   │
   ▼
input validation (UI + booking rules)
   │
   ▼
checkAvailability()   ← deterministic, authoritative
   │
   ▼
structured AvailabilityResult { available, reasons, reasonCodes }
   │
   ▼
explainAvailability(input, mockAdapter)
   ├── input validation   (reject -> fallback)
   ├── mock adapter call  (timeout / error / no-key -> fallback)
   └── output validation  (contradiction / invented details / too long -> fallback)
   │
   ▼
ExplainResult { source: 'ai' | 'fallback', text }
   │
   ▼
UI: explanation box (clearly labeled, never overrides the status)
```

The Available / Unavailable status shown in the result panel is always the source of truth. The explanation is labeled as mock / AI-generated and is explicitly **not a booking confirmation**. If the mock adapter fails or returns an unusable answer, a deterministic fallback explanation is shown instead.

### Demo modes

A "Demo: AI mode" selector lets you exercise the failure paths: Normal, Timeout, Error, No key, Contradicting answer, Too long.

## Verification

```
npm test
npm run typecheck
npm run lint
npm run build
```

All four must pass.
