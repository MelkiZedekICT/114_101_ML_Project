# `core/policy` (Phase 4, 4B, 6)

Planned modules:

- `policy.ts` — `Policy` interface & model-only inference wrapper
- `actionTable.ts` — editable 4-class `(v, w)` mapping
- `runtime.ts` — closed-loop `sense -> select -> preprocess -> predict -> act -> physics` (9 Hz default, Z26 history buffer)
- `expert.ts` — calibration gate & sim-data labelling expert (never drives evaluated runs)
- `dagger.ts` — DAgger dataset aggregation loop (Phase 6)
