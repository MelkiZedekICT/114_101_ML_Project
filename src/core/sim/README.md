# `core/sim` (Phase 3)

Planned modules:

- `world.ts`, `arenas.ts` — line-segment arenas `A1–A5` and polygon editor `A6` (units in metres)
- `robot.ts` — differential-drive kinematics (`dt = 1/60 s`, acceleration limits)
- `sensors.ts` — 24 ultrasonic rays with cone half-angle, noise, dropouts, grazing-angle miss
- `collision.ts`, `laps.ts` — circle-segment intersection and winding-angle lap counter
- `rng.ts`, `loop.ts` — deterministic `mulberry32` PRNG and fixed-timestep accumulator loop
