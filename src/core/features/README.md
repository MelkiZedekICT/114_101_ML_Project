# `core/features` (Phase 2 & 2B)

> **User-authored training/fitting code:** Per workspace invariant, model/pipeline fitting implementations here are authored by the user unless explicitly requested otherwise.

Planned modules:

- `configs.ts` — sensor configurations (`raw24`, `arc4`, `arc2`, `pca`, `selected`, `custom`)
- `scaler.ts` — Min-Max and Standard scalers fitted strictly inside training folds
- `pca.ts` — deterministic PCA fitted inside training folds
- `selection.ts` — greedy forward sensor selection
- `discretize.ts` — Fayyad-Irani MDL supervised discretization (Phase 2B)
- `cfs.ts` — WEKA `CfsSubsetEval` + `BestFirst` forward search with backtracking (Phase 2B)
