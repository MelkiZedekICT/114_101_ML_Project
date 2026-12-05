# `src/workers` (Phase 1–6)

Web Workers launched via `new Worker(new URL('./x.worker.ts', import.meta.url))`:

- `ml.worker.ts` — native TypeScript ML training & CV
- `py.worker.ts` — lazy-loaded Pyodide + `scikit-learn` / `scipy` execution
- `js.worker.ts` — isolated JS/TS user code execution
- `bench.worker.ts` — headless multi-seed closed-loop benchmark runner
