# `core/ml` (Phase 2, 2B, 2C, 7)

> **User-authored training code:** Per workspace invariant, model training implementations in this folder are authored by the user; Antigravity provides typed interfaces, metrics/CV/export harnesses, and worker plumbing.

Planned modules:

- `tree.ts`, `knn.ts`, `forest.ts`, `naivebayes.ts` — native TypeScript engine (Phase 2)
- `cnn.ts`, `paperknn.ts` — Hart (1968) Condensed Nearest Neighbor + PaperKNN pipeline (Phase 2B)
- `zoo.ts`, `backend.ts` — 28-model zoo registry & `ComputeBackend` interface (`BrowserBackend`, Phase 2C)
- `metrics.ts`, `cv.ts` — open-loop metrics (accuracy, macro-F1, MCC, confusion matrix, latency, MCU fit)
- `export-c.ts` — zero-malloc static C header generator (Phase 4C / 7)
