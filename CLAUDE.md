# Fly Producer

Measured MaleCNS motor subset (1,045 neurons, 17,224 edges) → simulated LIF activity → three bounded controls → AbletonOSC → Operator. Node only; verified on Windows/Live 12.4.3 and portable to Apple Silicon macOS/Live 12 Suite. Do not claim Mac Live verification until `npm run live-test` passes there. No Python, no GPU, no MIDI driver, no Suite beta.

## Commands

- `npm start` — app on http://127.0.0.1:4318
- `npm test` — run after any engine, OSC or server change
- `npm run doctor` / `npm run sim-test` / `npm run benchmark`
- `npm run setup:operator` — create ignored local Operator mappings once; never overwrites them
- `npm run live-test` — only while the app is stopped; both use reply port 11001

## Current work

`docs/FABLE-REVIEW-2-2026-09-14.md` section 2 is the task list. P0 first. Branch: `feature/exp1`.

## What to read

Start from this file plus `docs/FABLE-REVIEW-2-2026-09-14.md`, then only the source files the task names. Do not survey the repository or fan out search agents before asking.

Never read: `takes/*.jsonl` (up to 40 MB — add a CLI command instead), `docs/wiki/raw/*.json`, `vendor/fly-lab/data/locomotor_circuit.json`, `ableton/**`.

`docs/wiki/**` is historical research, not a spec. Do not scan it. Append to `docs/wiki/wiki/log.md` after a material decision; never rewrite old entries.

## Hard rules

- `vendor/**` is pinned and hash-checked by `tests/model.test.js`. Never edit it.
- No Python, no GPU, no new npm dependency without a concrete need.
- Keep these distinct in code, UI text and docs: measured anatomy, simulated activity, engineered stimulation, musical mapping, learning. The motor subset is not an uploaded brain, and the authored test phrase is not composed by the fly.
- Live output stays disabled until explicitly armed. No code path sends OSC to Live that the user did not arm.
- Verify integration changes against real Ableton readback, not unit tests alone.
- Recordings, Live sets, credentials and `config/local.json` stay out of git. Repository stays private.

`AGENTS.md` holds the same rules for Codex; keep the two in sync or delete it if Codex is no longer used.
