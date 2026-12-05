# `core/dataset` (Phase 1 & 2B)

Planned modules:

- `parse.ts` — header-less CSV parser in Web Worker (`Float64Array` features, `Uint8Array` labels)
- `derive.ts` — configurable angular-arc `24 -> 4 / 2` feature derivation
- `split.ts` — `P1` paper protocol, `P2` stratified k-fold, `P3` strict time-block split
- `validate.ts` — mean absolute difference validator against shipped `_4` and `_2` datasets
