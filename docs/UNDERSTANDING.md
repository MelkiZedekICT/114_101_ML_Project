# Stereo — Project Understanding

> Source reconciliation of `docs/MASTER-SHEET.pdf`, `docs/SPEC.pdf`, `docs/ADDENDUM-A.pdf`, `docs/csit91806.pdf`, and the Step A/B prompt.

## 1. Project Overview
**Stereo** (renamed from *SonarLab*) is a pure client-side, browser-only research platform for ultrasonic sensor dimensionality reduction and autonomous wall-following robot navigation, built with static Next.js on Vercel's free tier (no backend, no API routes, no paid services, no secrets). All ML training, user-pasted code execution (Pyodide/JS in Web Workers), and 2D closed-loop simulation run locally in the user's browser with deterministic seeds.

- **Core Goal & Research Questions:** Using the UCI *Wall-Following Robot Navigation Data* (SCITOS G5 robot, 24 ultrasonic sensors, 5,456 consecutive samples at 9 Hz across 4 classes), Stereo investigates:
  - **RQ1:** How much navigation performance is lost when reducing 24 sensors to 4 or 2?
  - **RQ2:** Which algorithms are most robust to sensor reduction?
  - **RQ3:** Does open-loop test accuracy predict closed-loop driving success (completing 2 laps with zero collisions)?
  - **RQ4:** Is physical sensor reduction (min-pooled 4/2 arcs) better than mathematical dimensionality reduction (PCA-k, CFS/greedy feature selection)?
- **Champion Model (`PaperKNN`, Z02):** Faithful implementation of Madi & Baba-Ali (2019): `MinMaxScaler` -> Hart (1968) **Condensed Nearest Neighbor (`CNN`)** set reduction on all attributes (never a convolutional neural network) -> WEKA-style **CFS** attribute selection (`CfsSubsetEval` symmetrical uncertainty on Fayyad-Irani MDL-discretized features + `BestFirst` forward search with backtracking) -> **KNN** (`k = 1` default) on the reduced prototype set and selected attributes.
- **28-Model Zoo (9 Families):** Extends the 4 baseline algorithms into 28 algorithms across Instance, Tree, Tree Ensemble, Boosting, Probabilistic, Linear, Kernel, Neural (including `Z26` temporal window MLP using a per-robot sensor history buffer), and Meta families (plus stretch `S01` RIPPER), with at least 20 required to run cleanly. Tier 1 (`Z01–Z07, Z09, Z15, Z19`) runs natively in TypeScript; Tier 2 runs via `scikit-learn` in a lazy-loaded Pyodide Web Worker, all routed through a `ComputeBackend` interface (`BrowserBackend` only). Evaluated with nested CV, Friedman/Nemenyi/Wilcoxon-Holm/McNemar statistics, MCU fit checks, and a 5-axis Impact Score (Accuracy 0.30, Behaviour 0.30, Efficiency 0.15, Footprint 0.15, Robustness 0.10).
- **Evaluation Protocols:**
  - **P1 (Paper):** Baselines via 10-fold CV; reduced KNN fit on the full dataset and tested on the full original dataset (reproducing the paper's optimistic self-hit numbers).
  - **P2 (Strict Random):** Stratified k-fold with all scaling, PCA, CNN, and CFS fitted strictly inside each training fold.
  - **P3 (Strict Time-Block):** Contiguous recording-order blocks as folds with strict in-fold fitting (eliminates temporal leakage from 9 Hz consecutive frames).
- **2D Simulator & Policy Runtime:** Fixed-step `1/60 s` differential-drive kinematics with acceleration limits, 24 ray-cast ultrasonic beams (cone, distance-proportional noise, dropouts, grazing-angle miss) across arenas `A1–A5` + custom `A6`, default **9 Hz** control rate, multi-robot ghost comparison (up to 8 slots), DAgger & sim-data generation (`expert.ts` labels only), and **strict model-only control** (`model.predict()` -> editable 4-row `ActionTable`, calibration gate required).
- **Deployment (`ModelBundle`, Phase 4C & 7):** Save/load `ModelBundle` JSON in IndexedDB, Deploy button binding a bundle to a simulator robot, "Published models" workflow via committing to `public/models` and pushing, plus zero-malloc static C header export (`export-c.ts`) for embedded targets (ATmega32A, Cortex-M0+, Cortex-M4F).

## 2. Final Phase Build Order (`MASTER-SHEET.pdf`)
*(Note: Per explicit user instruction, **all ML model training code will be written by the user**; in ML phases, Antigravity builds the dataset/simulator infrastructure, typed contracts, Web Worker plumbing, evaluation/UI views, and tests around user-authored training modules.)*
1. **Phase 0:** Scaffold, tooling, design system, first deployable static build (`out/`).
2. **Phase 1:** Dataset layer (`parse`, `derive`, `split`, `validate`) and Data Lab.
3. **Phase 2:** Native ML engine, features, evaluation.
4. **Phase 2B:** `PaperKNN` pipeline (`cnn`, `discretize`, `cfs`, `paperknn`), `P1/P2/P3`, ablations, Reproduction report.
5. **Phase 2C:** 28-model Zoo registry, `ComputeBackend` interface, native Tier 1 models.
6. **Phase 3:** Simulator core (`world`, `robot`, `sensors`, `collision`, `laps`, `A1–A6`, keyboard drive).
7. **Phase 4 + 4B:** Policy runtime, calibration gate, multi-robot HUD; `PaperKNN` pinned champion slot; history buffer (`Z26`).
8. **Phase 4C:** `ModelBundle` save/load (IndexedDB), Deploy button, Published models tab (`public/models`), C header export.
9. **Phase 5:** User-pasted Python (Pyodide) & JS Web Worker sandboxes with watchdogs and parity test.
10. **Phase 6 + 6B:** Benchmark runner, DAgger, robustness sweeps; Tier 2 sklearn adapters, study runner `S0–S4`, stats, leaderboard & impact analysis.
11. **Phase 7 + 8:** Export (JSON/Python/C/PNG/SVG/URL-hash), hardening, Playwright E2E, guided tour, final release.
*(Phase 9 cloud compute / Colab / Hugging Face is **dropped** per Master Sheet.)*

## 3. Contradictions & Ambiguities Resolved
| Item | Conflict / Ambiguity | Resolution |
| :--- | :--- | :--- |
| Project name | PDFs and prompt Section B2 use `SonarLab` / `SONARLAB`; top instruction says *"You are building Stereo... rename the whole project to stereo wherever needed."* | Renamed to **Stereo** (`STEREO` wordmark in status bar & landing, `Stereo` in prose/titles, `stereo` in `package.json`). |
| PDF directory | Prompt expects PDFs in `/docs`, but workspace root contained `SonarLab_*.pdf` and `csit91806.pdf`. | Copied PDFs into `docs/` (`MASTER-SHEET.pdf`, `SPEC.pdf`, `ADDENDUM-A.pdf`, `csit91806.pdf`) and extracted text into `docs/_text/*.md`. |
| Theme & colors | `SPEC` mentions generic dark theme + red sensor rays (`6.7`); prompt B2 specifies strict monochrome `#000000` palette, no red rays (brightness encodes distance), and dark-only (no light mode). | Prompt B2 wins: strict dark-only monochrome palette (`#000000` bg), semantic colors only for sparse status/4 classes. |
| Control rate | `SPEC` defaults to `10 Hz`; `ADDENDUM-A` & `MASTER-SHEET` specify `9 Hz` (matching UCI sampling). | `9 Hz` default (range 2–30 Hz). |
| Route count | `SPEC` defines 8 routes; `ADDENDUM-A` adds `/zoo`, `/reproduce`, `/leaderboard` (and study runner); Prompt B1 adds hidden `/design`. | Scaffold all 12 routes named in B1 (`/`, `/data`, `/sensors`, `/studio`, `/evaluate`, `/sim`, `/benchmark`, `/export`, `/zoo`, `/reproduce`, `/leaderboard`, hidden `/design`). |
| Scope & cloud | `ADDENDUM-A` proposes Phase 9 (Colab/HF) and 28-model zoo; `SPEC` has 12 core models; `MASTER-SHEET` keeps 28-model zoo + `ComputeBackend`, drops Phase 9, inserts Phase 4C. | Follow `MASTER-SHEET`: browser-only, 28-model zoo, `ComputeBackend` (`BrowserBackend` only), Phase 4C included, Phase 9 dropped. |
| CNN init & charts | `csit91806.pdf` Fig. 1 initializes `S = empty` vs Hart/`ADDENDUM-A` `S = {random sample}`; `SPEC` allows Recharts or Plotly. | Use `ADDENDUM-A` (`S = {one random sample}`); use lazy-loaded `recharts` per B1. |
| Phase 0 approval gate | `SPEC`/`MASTER-SHEET` say wait for plan approval before coding each phase; Step A5 says continue to Step B unless a blocking contradiction exists. | No blocking contradictions for Phase 0 -> continue into Step B, then stop after Phase 0. |

## 4. Verified vs. Unverified Facts
- **Verified in this session:**
  - `csit91806.pdf` (Madi & Baba-Ali, 2019) is present locally and confirms 5,456 rows, 3 files, 9 Hz collection, Table 2–5 reproduction accuracies, reduction sizes (169, 369, 952), and kept attribute counts (2/4, 7/24), while **not stating** `k`, CV fold count, or which exact sensor indices were kept.
  - Antigravity rules locations verified from built-in `agy-customizations` docs and `antigravity.google/docs/rules-workflows`: `.agents/rules/*.md` (`trigger: always_on`) and `AGENTS.md` / `GEMINI.md` at repo root. Saved to `.agents/rules/stereo.md`.
  - Secondary UCI/literature summaries confirm class counts (`2205` Move-Forward, `826` Slight-Right-Turn, `2097` Sharp-Right-Turn, `328` Slight-Left-Turn), `US1 = 180 deg`, `US2 = -165 deg`, and 60-degree arcs for `SD_front/left/right/back`.
  - Vercel Hobby tier verified as strictly personal/non-commercial (`vercel.com` docs: 100 GB bandwidth/mo, 1M CDN requests/mo). Pyodide current releases tracked at `0.29.5` / `314.0.8` on jsDelivr.
- **Unverified (deferred to later phases):**
  - Exact raw UCI `.data` files (`sensor_readings_24/_4/_2.data`) — not yet downloaded (Phase 1); exact clockwise vs counter-clockwise sensor-index progression, arc boundary inclusivity, and exact max range (>5.018 m seen in Table 1) must be verified numerically by `derive.ts` + `validate.ts` in Phase 1.
  - Full PDF text of the 2018 AISI conference paper (only abstract/summaries seen; MCLS mentioned in summaries vs pure Hart CNN in 2019 `csit91806.pdf`).
  - Exact `ModelBundle` JSON schema from prior chat ("Deployment answer") — needed in Phase 4C.
  - Exact Pyodide CDN `scikit-learn` / `scipy` wheel compatibility for the pinned release — verify in Phase 5.

## 5. Questions for You (Phase 0 Blocking Check)
**0 blocking questions for Phase 0** — all Phase 0 choices are unambiguously resolved above. Before Phase 1 / 2B / 4C, I will confirm: (1) UCI download/arc tolerance thresholds in Phase 1, (2) PaperKNN reproduction tolerances in Phase 2B, and (3) exact `ModelBundle` JSON fields in Phase 4C.
