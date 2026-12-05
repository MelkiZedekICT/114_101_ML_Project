---
trigger: always_on
---

# Stereo — Workspace Rules & Invariants

These non-negotiable engineering, scientific, and design rules apply to every session and every phase of **Stereo** (renamed from SonarLab across all code, UI, and documentation).

## 1. Document Precedence & Build Order

When documents conflict, precedence is:

1. Explicit user instructions in chat override everything:
   - Simplified **4-tab** workspace only:
     1. `/techniques` — **Techniques & Sim** (9 user-trained Colab techniques: Linear Regression, Multiple Regression, Logistic Regression, Maximum Likelihood Estimation, Principal Component Analysis, Random Forest, Decision Trees, KNN, Naive Bayes + Colab link + JSON upload + autonomous 3-path **Easy / Medium / Hard** simulator)
     2. `/paper` — **Base Paper** (Madi & Baba-Ali 2019 comparison & Base Paper Colab model)
     3. `/differences` — **What We Did Differently**
     4. `/comparison` — **Full Comparison (Ours vs Base Paper)** + Export Results
   - **Zero ML training code authored by AI (STRICT):** User trains ALL 9 techniques and the Research Paper model (`PaperKNN`) in Google Colab themselves and imports exported JSON weights/metrics into Stereo. Stereo only runs pure deterministic inference on imported JSON artifacts.
2. `docs/MASTER-SHEET.pdf`
3. `docs/ADDENDUM-A.pdf`
4. `docs/SPEC.pdf`

## 2. Non-Negotiable Engineering & Scientific Rules (SPEC 1.4 & Addendum A 8.2)

- **User-authored model training code (STRICT):** All ML model training code (native classifiers, PaperKNN/CNN/CFS training logic, and model training pipelines in `src/core/ml/`, `src/core/features/`, and training workers) MUST be written by the user unless explicitly instructed otherwise. In Phases 2, 2B, 2C, and 6B, Antigravity should only scaffold typed interfaces/contracts, UI, worker plumbing, and test harnesses, then hand off training code authorship to the user.
- **Model-only control:** In simulation, robot actions `(v, w)` must come strictly from the selected model's `predict()` output mapped through the editable action table. No hidden fallback heuristics. Optional safety shield is OFF by default and, when ON, marks runs `'shielded'` and excludes them from leaderboards.
- **No backend, no secrets:** Static Next.js export (`output: 'export'`, `images: { unoptimized: true }`) hosted on Vercel free tier. Zero API routes, zero server actions, zero middleware, zero server-side code execution, zero environment variables, zero secrets, zero analytics/trackers, zero Colab/HF dependency.
- **No data leakage:** Scalers, PCA, CFS attribute selection, and Hart's CNN set reduction must be fitted strictly inside each training fold for protocols `P2` (strict random CV) and `P3` (strict time-block split). `P1` (paper protocol) is reported separately as the faithful paper reproduction.
- **Champion model (`PaperKNN`, Z02):** Min-Max scale on training fold -> Hart (1968) Condensed Nearest Neighbor (`CNN`, seeded) on all attributes -> WEKA-style CFS (`CfsSubsetEval` symmetrical uncertainty on Fayyad-Irani MDL-discretized features + `BestFirst` forward search with backtracking, stop after 5 non-improving expansions) -> KNN (`k=1` default). In this project, **CNN always means Condensed Nearest Neighbor, never a convolutional neural network**.
- **Compute abstraction:** From Phase 2/2C onward, all model training routes through `ComputeBackend` (`BrowserBackend` only).
- **Determinism:** Every training run, CV split, CNN scan, benchmark, and simulation takes an explicit seed (`mulberry32`). Same `(seed, config)` must reproduce identical results. Default simulator physics is `dt = 1/60 s` and default control rate is **9 Hz** (range 2–30 Hz).
- **Untrusted user code:** User-pasted Python (Pyodide) and JS/TS always run inside dedicated Web Workers with watchdog timeouts (60 s training, 50 ms per-predict) and never on the main thread.
- **Lazy loading & performance budget:** Pyodide (from jsDelivr CDN, pinned version), Monaco editor, Recharts, and heavy simulator/chart views load lazily on demand. Landing page JS budget must stay under 300 KB gzipped.
- **Verification:** Verify dataset/paper/library facts from official sources; report unverified gaps honestly. Every phase ends with passing lint, typecheck, unit/parity/e2e tests, and static build (`out/`).

## 3. Visual Identity ("Grok-style monochrome + quant terminal")

- **Dark-only:** Pure black `#000000` background (`--bg`). No light mode or theme toggle.
- **Color tokens (no off-palette colors):**
  - Chrome: `--bg #000000`, `--surface #0a0a0a`, `--surface-2 #111111`, `--border #1f1f1f`, `--border-strong #2e2e2e`, `--text #fafafa`, `--text-dim #a3a3a3`, `--text-mute #6b6b6b`.
  - Semantic status (data/state only, muted & sparse): `--ok #6ee7a0`, `--warn #f5c451`, `--bad #ff5c5c`.
  - Navigation classes (always paired with text label or shape): Move-Forward `#f5f5f5`, Slight-Right `#8ab4f8`, Sharp-Right `#f2c14e`, Slight-Left `#c792ea`.
- **Rules:** 1px hairline borders, radius `6px` (`999px` only for small pills). No gradients, no glow, no drop shadows (focus rings only: `1px` white at 60% opacity).
- **Typography:** `Geist Sans` for UI; `Geist Mono` (`tabular-nums`, right-aligned numerics) for all numbers, IDs, code, and table values. Micro-labels 10–11px uppercase `tracking-[0.08em]` `--text-mute`. Body 13px; dense tables 12px with 28px rows.
- **Charts & Simulator:** 1px lines, no area fills/gradients, grid `#1a1a1a`, grayscale heatmaps, black arena with `1.5px` white walls, thin dim grayscale sensor rays (brightness encodes distance), white outline robot circle with heading tick.
- **Motion, Icons & Copy:** 120–160ms opacity/translate only (`prefers-reduced-motion` respected). `lucide-react` stroke `1.5`. Zero emojis anywhere. Terse, technical copy. WCAG AA contrast on all text pairs.
