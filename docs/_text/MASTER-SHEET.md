# Extracted from docs/MASTER-SHEET.pdf


---
## Page 1

SonarLab - Master Sheet
Page 1
SonarLab - Master Sheet
One-page reconciliation of the main spec, Addendum A and the deployment answer.
Free tools only, browser-only, built from the core.
1. Which document wins
 Document
Use it for
Status
Main spec
(SonarLab_Antigravity_Application_Spec)
Architecture, simulator, screens, phases 0-8, Vercel
steps
Base; overridden where
below says so
Addendum A (PaperModel_Zoo_Cloud)
PaperKNN champion, 28-model zoo, protocols
P1-P3, impact analysis
Wins on conflicts. Ignore
its Section 6 cloud parts
and Phase 9 (costs money
or risk)
Deployment answer (chat)
ModelBundle, save/load, publish via public/models
Becomes Phase 4C
(below)
2. Final decisions
  Free and browser-only: Vercel free tier, GitHub, IndexedDB, Pyodide from its public CDN. No backend, no paid
cloud, no Colab or Hugging Face dependency.
 Champion model: PaperKNN = Condensed Nearest Neighbor set reduction, then CFS attribute selection, then KNN
(CNN means Condensed Nearest Neighbor, not a convolutional network).
 Study: 28 algorithms (at least 20 must run), 6 sensor configs, protocols P1 paper, P2 strict random, P3 strict
time-block, impact score on 5 axes.
 Simulator: model-only control, deterministic seeds, default control rate 9 Hz.
 Deployment: Deploy button binds a model to a robot; ModelBundle JSON saved in IndexedDB; publish by
committing it to public/models and pushing; C header export for real hardware.
3. Final build order
 Order
Phase
What
1
0
Scaffold, tooling, first Vercel deploy
2
1
Dataset layer and Data Lab
3
2
Native ML engine, features, evaluation
4
2B
PaperKNN pipeline and reproduction report
5
2C
Zoo registry, ComputeBackend interface, native Tier 1 models
6
3
Simulator core
7
4 + 4B
Policy runtime; PaperKNN as champion slot; history buffer
8
4C
Model Bundle and Deployment (save/load, deploy button, Published models tab)
9
5
Paste your own Python/JS code (Pyodide)
10
6 + 6B
Benchmark, DAgger; then Tier 2 sklearn models, study runner, statistics, leaderboard
11
7 + 8
Export (C header, figures), hardening, final release
-
9
Dropped (cloud). Optional later: notebook export only
4. Master prompt for Antigravity (send once)
 Read docs/SPEC, docs/ADDENDUM-A and docs/MASTER-SHEET. The master sheet's build order and decisions win on any
conflict. Rules: free tools only; static Next.js app on Vercel; no backend, no secrets, no paid services;
robot actions come only from the selected model's predict output; PaperKNN (Condensed Nearest Neighbor, then
CFS attribute selection, then KNN) is the champion; evaluate under P1/P2/P3 with all fitting inside the training



---
## Page 2

SonarLab - Master Sheet
Page 2
fold; user code only in Web Workers; verify facts about the paper, UCI data and library versions from official
sources and tell me what you could not verify. Work one phase at a time in the master-sheet order, post a plan
artifact before coding each phase, and stop at the end of each phase.
5. Still to verify yourself
  Paper details: 2018 vs 2019 version, the value of k, fold count, which sensors attribute selection kept.
 UCI details: sensor arcs, angle convention, maximum range, class counts.
 Antigravity: where workspace rules files live; Vercel free-tier terms (personal use).

