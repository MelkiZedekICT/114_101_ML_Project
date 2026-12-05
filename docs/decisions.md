# Stereo — Architectural & Design Decisions

## Step A — Document Reconciliation & Workspace Setup

1. **Project Renamed to `Stereo`**
   - *Decision:* Standardized naming to `Stereo` (`STEREO` wordmark in status bar and landing page, `stereo` in `package.json`, `.agents/rules/stereo.md`, and docs) across all code and UI, overriding `SonarLab` / `SONARLAB` in the PDFs and Section B2 template text.
   - *Why:* Top-level user instruction explicitly mandates `"You are building Stereo... rename the whole project to stereo wherever needed."`

2. **PDF Placement & Text Extraction (`docs/`)**
   - *Decision:* Copied `SonarLab_Master_Sheet.pdf`, `SonarLab_Antigravity_Application_Spec.pdf`, `SonarLab_Addendum_A_PaperModel_Zoo_Cloud.pdf`, and `csit91806.pdf` into `docs/` as `MASTER-SHEET.pdf`, `SPEC.pdf`, `ADDENDUM-A.pdf`, and `csit91806.pdf`, and extracted text to `docs/_text/*.md`, leaving root copies intact.
   - *Why:* Matches expected `docs/` references without destructively removing the user's original files in the workspace root.

3. **Workspace Rules Location (`.agents/rules/stereo.md`)**
   - *Decision:* Stored non-negotiable invariants and design rules in `.agents/rules/stereo.md` with `trigger: always_on` frontmatter, and initialized Git at repository root (`main`).
   - *Why:* Verified directly from Antigravity's built-in `agy-customizations` docs and `antigravity.google/docs/rules-workflows` (`<project-root>/.agents/rules/*.md` with `trigger: always_on` is discovered automatically up to the Git repo root).

## Phase 0 — Scaffold, Tooling & Monochrome Terminal Design

4. **Dark-Only Monochrome Palette & Contrast Handling**
   - *Decision:* Mapped the exact B2 token palette into CSS variables (`:root`) and Tailwind v4 `@theme inline`, removing all light-mode variables. Kept `--text-mute` at `#6b6b6b` strictly as specified, while using `--text-dim` (`#a3a3a3`, `>= 7.49:1` on all three surface blacks) for all readable labels, table headers, and control text.
   - *Why:* Mathematical WCAG 2.1 auditing (`src/lib/contrast.ts`, `tests/unit/contrast.test.ts`) showed `#6b6b6b` measures `3.94:1` on `#000000`, `3.72:1` on `#0a0a0a`, and `3.54:1` on `#111111` — passing the `3.0:1` UI/large threshold but below `4.5:1` for small text. Using `--text-dim` for readable text guarantees WCAG AA `>= 4.5:1` across all interactive/readable text without altering the requested `--text-mute` token value.

5. **Static Export (`output: 'export'`) & Offline Font Self-Hosting**
   - *Decision:* Configured `next.config.ts` with `output: 'export'` and `images: { unoptimized: true }`, loaded `GeistSans` and `GeistMono` via `geist/font/sans` and `geist/font/mono` (Vercel's official `next/font/local` package), and added `scripts/serve-out.mjs` so Playwright and local previews test the actual static `out/` export offline.
   - *Why:* Ensures builds and runtime work 100% offline with zero network calls to `fonts.googleapis.com` during `next build`, zero API routes/middleware, and truthful verification of the static Vercel `out/` directory.

6. **Lazy-Loaded Recharts & Hidden `/design` Gallery**
   - *Decision:* Wrapped Recharts in `LazyMonochromeLineChart` (`next/dynamic(..., { ssr: false })`) and placed `/design` off the primary `IconRail` and default `CommandPalette` navigation list.
   - *Why:* Keeps the landing page (`/`) bundle lightweight (well under the 300 KB gzipped budget) and satisfies the hidden `/design` gallery requirement while keeping `/design` accessible by direct URL and verified in E2E tests.

7. **Repository Layout Fidelity (SPEC 4.2 + Addendum A)**
   - *Decision:* Created directory stubs with `README.md` summaries for `public/data/`, `public/models/`, `src/core/{dataset,features,ml,sim,policy,sandbox}/`, `src/workers/`, and `tests/parity/`. Scaffolded all 12 routes (`/`, `/data`, `/sensors`, `/zoo`, `/studio`, `/reproduce`, `/evaluate`, `/sim`, `/benchmark`, `/leaderboard`, `/export`, `/design`).
   - *Why:* Preserves exact architectural boundaries for Phases 1–8 without implementing any later-phase logic prematurely.

8. **User-Authored Model Training Code**
   - *Decision:* Recorded in `.agents/rules/stereo.md` that the user will write the model training code themselves in later phases (`src/core/ml/`, `src/core/features/`).
   - *Why:* Explicit user instruction in chat overrides automatic ML implementation in Phases 2/2B/2C; Phase 0 leaves those directories strictly as documented stubs.

9. **Next.js 16.4.6 Webpack Export & Windows Segment Path Normalization**
   - *Decision:* Configured `npm run build` as `next build --webpack && node scripts/fix-win-export.mjs`.
   - *Why:* Next.js 16.4.6 Turbopack panicked when processing `geist` font CSS modules in this environment, and Next 16's Windows static exporter emits nested `__next.<seg>/__PAGE__.txt` directories instead of flat `__next.<seg>.__PAGE__.txt` files (`collectSegmentPaths` keeps `\` separators). `fix-win-export.mjs` flattens those segment payloads on Windows and is a zero-op on Linux/Vercel.

## Phase 1 — Dataset Layer & Data Lab

10. **Verified UCI Sensor Arc Discrepancy (`shipped-exact` vs `names-literal`)**
    - *Decision:* Implemented `deriveFrom24` (`src/core/dataset/derive.ts`) with three named presets (`shipped-exact`, `symmetric-front0`, `names-literal`) plus custom sensor-index toggles and a `5.0 m` cap toggle.
    - *Why:* Official UCI files (`sensor_readings_24.data`, `_4.data`, `_2.data`, `Wall-following.names`) revealed that `Wall-following.names` prose describes `US1 (180°)` as front and `US13 (0°)` as back, whereas numerical validation against `sensor_readings_4.data` and `_2.data` achieves `MAD = 0.000000` when `SD_front = min(US11..15, 5.0)` (centered on `US13`, 0°), `SD_left = min(US18..20, 5.0)` (+90°), `SD_right = min(US5..9, 5.0)` (-90°), and `SD_back = min(US23..24, 5.0)` (180°). Exposing both presets transparently lets the user inspect the difference and pick the convention before Phase 3 simulator alignment.

11. **Typed-Array Web Worker Ingestion (`dataset.worker.ts`)**
    - *Decision:* Executed CSV parsing, `deriveFrom24` validation, `computeDatasetStats`, and `P1/P2/P3` split generation inside `src/workers/dataset.worker.ts` using `Float64Array` features and `Uint8Array` labels, instantiated via `new Worker(new URL('../../workers/dataset.worker.ts', import.meta.url))`.
    - *Why:* Keeps the main UI thread responsive and avoids bundling dataset CSVs into Next.js JS chunks.

## Feature Configs, Eval Contracts & 2D Simulator (`/sensors` + `/sim`)

12. **Zero-Training Contracts & User-Owned Method Slots**
    - *Decision:* Implemented only deterministic feature slicing (`src/core/features/configs.ts`), evaluation metric computation (`src/core/ml/metrics.ts`), and `ModelSpec` / `ModelSlot` / `ComputeBackend` contracts (`src/core/ml/types.ts`). Left all classifier training implementations unauthored so the user supplies their own Python/JS code in Model Studio.
    - *Why:* Honors both the strict user-authored training code rule and the user's streamlined 5-step workflow.

13. **2D Simulator Alignment with Verified UCI Sensor Angles**
    - *Decision:* Mounted the 24 simulator beams at `UCI_24_SENSOR_ANGLES_DEG` (`US13 = 0°` Front, `US19 = +90°` Left, `US7 = -90°` Right, `US1 = 180°` Back) with `60 Hz` fixed-step integration, `9 Hz` default control rate, winding-angle lap counter (`2` clockwise laps = `success`), and Arenas `A1–A6`.
    - *Why:* Guarantees identical sensor geometry between UCI training rows and simulated ultrasonic rays.

## Code Upload Studio, Worker Sandboxes & Multi-Method Robot Policy (`/studio`, `/evaluate`, `/reproduce`, `/sim`, `/export`)

14. **Worker-Isolated User Code Sandboxes (`py.worker.ts` & `js.worker.ts`)**
    - *Decision:* Executed all user-uploaded and starter-template training code exclusively inside dedicated Web Workers (`src/workers/py.worker.ts` backed by Pyodide `v0.27.5` `scikit-learn 1.6.1`/`numpy 2.0.2`, and `src/workers/js.worker.ts` for offline JavaScript) governed by `src/core/ml/backend.ts` with a `60 s` training watchdog and `50 ms` per-predict watchdog.
    - *Why:* Honors the user-authored training code rule while protecting UI responsiveness and ensuring leaked features never cross CV fold boundaries (`P2`/`P3`).

15. **Model-Only Policy Runtime & Multi-Robot Ghost Comparison (`src/core/policy/`)**
    - *Decision:* Added `createRunnerState` and `stepMultiRobotControlBatch` allowing up to 8 robots in `/sim` to run different saved method slots (`PaperKNN`, `KNN`, `Logistic`, `Linear`, `Tree`, custom uploaded models, or explicit `Manual Drive`) simultaneously through each method's editable `ActionTable`. Safety Shield defaults to `false` and marks shielded runs cleanly. Hand-written `expert.ts` is isolated strictly to the `runCalibrationGate` check on Arena `A1`.
    - *Why:* Lets users compare exactly how different training methods and action mappings behave side by side in the same deterministic arena without hidden fallback overrides.

## Focused 4-Tab Colab-Trained Architecture & 3-Path Autonomous Simulator

17. **Sweep to 4 Workspace Tabs & Pure Colab JSON Inference (`src/core/colab/`)**
    - *Decision:* Swept all 11 auxiliary routes and browser training sandboxes down to strictly `/` + 4 primary tabs (`/techniques`, `/paper`, `/differences`, `/comparison`), replacing client-side ML training workers with pure deterministic JSON artifact evaluation (`src/core/colab/inference.ts`) + Google Colab notebook link storage (`useColabStore`) + copyable Python export helper (`COLAB_EXPORT_SNIPPET`).
    - *Why:* Explicitly requested by the user so all 9 techniques and the Base Paper `PaperKNN` model are trained in Google Colab by the user themselves and imported as lightweight JSON for comparison and autonomous simulation.

18. **3 Progressive Autonomous Paths (`Easy`, `Medium`, `Hard`)**
    - *Decision:* Configured `DIFFICULTY_PATHS` in `src/core/sim/arenas.ts` (`Easy Path`, `Medium Path`, `Hard Path`) paired with `stepColabRunner` (`src/core/policy/colabRunner.ts`) so any Colab model runs closed-loop at 60 Hz / 9 Hz and records a `0..100` path score without fallback heuristics.
    - *Why:* Lets every Colab technique prove real autonomous wall-following navigation beyond static offline CSV accuracy.


