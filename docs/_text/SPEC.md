# Extracted from docs/SPEC.pdf


---
## Page 1

SonarLab - Antigravity application specification
Page 1
SonarLab
Ultrasonic-array ML navigation platform: train, tune and test any algorithm on real-time
simulated robots
Application specification and phase-by-phase build plan for Google Antigravity,
deployable on Vercel
Item
Value
Project
Ultrasonic sensor array dimensionality reduction and real-time obstacle-avoidance classification for
autonomous mobile robots
Classical ML scope
Multiclass navigation action classification (Move-Forward, Slight/Sharp turns); 24-sensor vs 4-sensor vs
2-sensor; Decision Tree, KNN, Random Forest, Naive Bayes
Dataset
UCI Machine Learning Repository - Wall-Following Robot Navigation Data (SCITOS G5 robot, 24
ultrasound sensors)
Reference paper
Classification Techniques for wall following robot navigation: a comparative study
Delivery target
Pure client-side web app (no backend), deployed on Vercel; entire project works in simulation
Key promise
Whatever model the user selects or pastes is the ONLY thing that decides what the simulated robot
does
How to use this document
1) Put this PDF (or its text) in the repo as docs/SPEC and tell Antigravity to read it first. 2) Build one phase at a time (Section 11).
Each phase has acceptance criteria and a ready-made prompt. 3) Do not ask the agent to build everything in one shot; large single
prompts produce shallow work. 4) Antigravity supports workspace rules/instructions files; check its current docs for the exact
location and put the 'Non-negotiable rules' of Section 1.4 there so the agent re-reads them every session.



---
## Page 2

SonarLab - Antigravity application specification
Page 2
1. Direct answers to your questions
1.1 How do we simulate the robot and its movement?
Use a 2D top-down simulator written in TypeScript and drawn on an HTML Canvas, running inside the browser. Do
not use Gazebo, ROS or Webots for the deployed product: they need native processes and a GPU/desktop environment
and cannot run on Vercel. A 2D simulator is also the right fidelity for this project, because the dataset itself is a flat ring of
24 range readings. The simulator has four parts:
  World: an arena described as line segments (walls, pillars). Metres as unit.
 Robot body: differential-drive kinematics integrated with a fixed time step: x' = x + v cos(theta) dt, y' = y + v sin(theta)
dt, theta' = theta + w dt, with acceleration limits so motion looks real.
 Ultrasonic sensors: 24 rays, 15 degrees apart, ray-cast against the wall segments, then corrupted with
distance-proportional noise, random dropouts and a grazing-angle miss (ultrasonic beams do not return from walls hit
at a very shallow angle).
 Loop: physics at 60 Hz, ML decision at a configurable control rate (default 10 Hz), rendering with
requestAnimationFrame.
1.2 After training, how do we integrate the model into the robot?
The model becomes the robot's policy. At every control tick the closed loop is:
 sense:     24 raw ranges from the ray-cast sensors (+ noise)
select:    feature vector for the chosen config (24 / 4 / 2 / PCA-k / custom subset)
preprocess scaler (fitted on training data only), optional user preprocess()
decide:    class = model.predict(features)      <-- the ONLY decision-maker
act:       (v, w) = ACTION_TABLE[class]         e.g. Sharp-Right-Turn -> (0.05 m/s, -1.0 rad/s)
physics:   integrate pose for the next dt, check collision, log telemetry
There is no hidden rule-based driver. A safety shield exists only as an optional toggle that is OFF by default and, when
ON, is clearly flagged in the results (those runs are marked 'shielded' and excluded from leaderboards).
1.3 Do we need to build a full platform?
For your stated goal (any algorithm, paste code, tune, watch real-time robots) yes, but it is one static web application,
not a multi-service system. The key architectural decision is that all training, user code and simulation run in the
user's browser:
  Vercel serves static files only. Vercel serverless functions are short-lived and cannot host long training jobs or a
running simulation, and executing arbitrary pasted code on your server would be a security hole.
 Python code is executed with Pyodide (CPython compiled to WebAssembly, includes numpy and scikit-learn) inside
a Web Worker. This lets users paste real scikit-learn code with no backend.
 JavaScript/TypeScript user code runs in a separate sandboxed Web Worker.
 Your four required algorithms also ship as a fast native TypeScript engine, so the app is instant for the core use case
and Pyodide is loaded lazily only when needed.
1.4 Non-negotiable rules for the agent (copy into Antigravity workspace rules)
  Model-only control: in simulation, robot actions must come only from the selected model's predict output mapped
through the action table. No fallback heuristics.
 No backend, no secrets: the app must work as a static export. No API routes, no server-side code execution, no
environment variables required.
 No data leakage: scalers, PCA and feature selection are fitted inside each training fold only.
 Determinism: every simulation and every training run takes a seed; the same seed must reproduce the same result.
 User code is untrusted: runs only in Web Workers with a timeout (terminate the worker on overrun); never
evaluated on the main thread.
 Lazy loading: Pyodide and Monaco load only on demand; the landing page JS budget is under 300 KB gzipped.
 Every phase ends with passing tests and a Vercel preview build.



---
## Page 3

SonarLab - Antigravity application specification
Page 3
2. Research design and what the app must let you show
2.1 Research questions
  RQ1: How much navigation accuracy is lost when the 24-sensor ring is reduced to 4 and to 2 sensors?
 RQ2: Which algorithm (Decision Tree, KNN, Random Forest, Naive Bayes) is most robust to that reduction?
 RQ3: Does open-loop accuracy (test-set) predict closed-loop behaviour (does the robot actually complete laps
without collisions)?
 RQ4: Is it better to physically remove sensors (4/2 sensor min-pooled arcs) or to mathematically reduce 24 readings
(PCA-k, feature selection)?
2.2 Experiment matrix
 Axis
Values
Sensor configuration
24 raw | 4 (front, left, right, back) | 2 (front, left) | PCA-4 and PCA-2 from the 24 | greedy-selected best 4
and best 2 of the 24 | custom (click sensors on a robot diagram)
Algorithm
Decision Tree, KNN, Random Forest, Gaussian Naive Bayes (built-in) + any user-pasted algorithm
Evaluation split
(a) stratified 10-fold CV; (b) time-ordered block split (rows are consecutive robot readings, so random
shuffling leaks near-duplicate samples); report both
Open-loop metrics
accuracy, macro-F1, per-class precision/recall/F1, confusion matrix, training time, inference latency per
sample, model size
Closed-loop metrics
success (2 laps, zero collisions) rate over N seeds, collisions, mean absolute wall-distance error, lap
time, action-switch rate (jitter), crash location heat map
Robustness sweeps
sensor noise sigma, dropout probability, start-pose jitter, wheel slip
The 12 core models (3 native sensor configs x 4 algorithms) form the main results table, directly comparable with the
reference paper's open-loop accuracy table. Everything else is the extension that makes the project stronger than a
re-run of the paper.
3. Dataset specification
Verify every fact in this section against the UCI dataset page when you download it (the agent cannot rely on
memory). Facts below are what the dataset documentation is understood to state.
 Property
Detail
Source
UCI ML Repository, Wall-Following Robot Navigation Data. Robot: SCITOS G5 with 24 ultrasound sensors
arranged in a ring, 15 degrees apart, driven clockwise around a room while following the wall.
Files
sensor_readings_24.data, sensor_readings_4.data, sensor_readings_2.data (comma separated, no
header, last column is the class label). Bundle all three in /public/data.
Rows
5456 per file
Classes
Move-Forward, Slight-Right-Turn, Sharp-Right-Turn, Slight-Left-Turn (no Sharp-Left class). Class balance
is skewed (roughly 2205 / 826 / 2097 / 328, verify), so report macro-F1 and offer class weights /
stratification.
4-sensor version
front, left, right, back - each is the minimum reading over an angular arc of the 24-ring (arc limits: take from
the dataset documentation).
2-sensor version
front and left only.
3.1 Dataset implementation requirements
  Parser for header-less CSV in a Web Worker; typed arrays (Float64Array) for features, Uint8Array for labels.
 Derive-from-24 function with configurable arc definitions that produces the 4- and 2-sensor features. A validation
tool compares derived features with the shipped sensor_readings_4 / _2 files (report mean absolute difference). If
they differ, show it; the user decides which to trust. This also fixes the sensor-index-to-angle convention that the
simulator must reuse.



---
## Page 4

SonarLab - Antigravity application specification
Page 4
 Data Lab page: class distribution bar chart, per-sensor box plots, polar plot of mean reading per sensor per class,
correlation heat map of the 24 sensors (adjacent sensors are strongly correlated - this is the visual motivation for
dimensionality reduction), time-series strip of the label sequence.
 Users can upload their own CSV with the same format (and a column-mapping dialog) to run the same pipeline.
Important simulation caveat: the domain gap
The UCI data comes from a real robot and real sonar. Your simulator's sensor model will never match it exactly, so a model with
95% test accuracy on UCI may still drive badly in simulation. This is a legitimate research finding, not a bug. The platform therefore
offers three training sources: UCI, Sim-generated (Section 6.6) and Mixed. Always show open-loop vs closed-loop side by side.
4. System architecture
VERCEL - static hosting + CDN only: HTML, JS, WASM, CSV datasets (no backend, no server-side user code)
USER'S BROWSER TAB (everything below runs on the user's machine)
React UI (Next.js client components, Tailwind, Monaco editor)
Data Lab | Sensors and Features | Model Studio | Evaluation | Simulator | Benchmark | Export
Worker A: Native ML
TypeScript: Tree, KNN, RF, NB,
 PCA, CV, metrics, C export
Worker B: Pyodide
Python + numpy + scikit-learn
 runs user-pasted Python
Worker C: JS sandbox
 user-pasted JS/TS model
no DOM, no network, timeouts
Policy runtime
sensors -> features -> scaler
 -> model.predict(x) -> class
 -> action table -> (v, w)
Simulator core (Canvas)
 fixed-step physics, ray-cast
ultrasonic sensors, arenas,
 collision, laps, metrics
Storage
IndexedDB: datasets, models,
 runs. URL hash: shareable
 experiment config
4.1 Technology stack
 Layer
Choice
Why
Framework
Next.js (App Router) + TypeScript, static export (output:
'export')
Native Vercel support, zero config, but no server
needed
Styling / UI
Tailwind CSS, shadcn/ui, lucide icons
Fast, consistent, dark theme for a lab-tool look
Charts
Recharts or Plotly (lazy loaded)
Confusion matrices, box plots, polar plots, learning
curves
Code editor
Monaco editor (lazy loaded)
Python/JS editing with syntax highlighting
Simulator render
HTML Canvas 2D (own code). Optional Three.js view
later
Full control, 60 fps with 8 robots x 24 rays
Native ML
Own TypeScript implementations on typed arrays
Control, determinism, tree export to C, easy parity
tests
Python ML
Pyodide in a Web Worker (numpy, scipy, pandas,
scikit-learn via loadPackage), pinned to a stable release
Real scikit-learn from pasted code, no backend
State
Zustand + IndexedDB (idb-keyval)
Persist datasets, trained models and run logs locally
Testing
Vitest (unit), Playwright (e2e), golden-file tests
Deterministic simulator and ML parity checks
Deploy
GitHub repo -> Vercel project, preview deployment per
branch
Free tier is sufficient: everything is static



---
## Page 5

SonarLab - Antigravity application specification
Page 5
4.2 Repository layout
 sonarlab/
  docs/                    SPEC (this document), decisions.md
  public/data/             sensor_readings_24.data, _4.data, _2.data, README with UCI citation
  src/
    app/                   Next.js routes: /, /data, /sensors, /studio, /evaluate, /sim,
                           /benchmark, /export
    core/
      dataset/             parse.ts, derive.ts (24 -> 4/2), split.ts (stratified + time-block), validate.ts
      features/            configs.ts, scaler.ts, pca.ts, selection.ts
      ml/                  tree.ts, knn.ts, forest.ts, naivebayes.ts, metrics.ts, cv.ts, export-c.ts
      sim/                 world.ts, robot.ts, sensors.ts, arenas.ts, loop.ts, collision.ts, laps.ts, rng.ts
      policy/              policy.ts (interface), actionTable.ts, runtime.ts, expert.ts, dagger.ts
      sandbox/             jsWorker.ts, pyodideWorker.ts, contract.ts, templates/
    workers/               ml.worker.ts, py.worker.ts, js.worker.ts, bench.worker.ts
    components/            editors, charts, SimCanvas, HUD, SensorRingPicker, ConfusionMatrix ...
    store/                 zustand slices
  tests/                   unit/, parity/, e2e/
5. ML engine and the 'paste your own code' contract
5.1 Built-in algorithms (Worker A, native TypeScript)
 Algorithm
Tunable hyperparameters shown in UI
Notes
Decision Tree (CART)
criterion (gini/entropy), max_depth, min_samples_split,
min_samples_leaf, class_weight, seed
Show the learned tree as a diagram; export
as nested if/else C code
KNN
k, distance metric (euclidean/manhattan), weights
(uniform/distance), standardise on/off
Brute force over typed arrays; show nearest
neighbours in feature space for the current
robot state
Random Forest
n_estimators, max_depth, max_features, bootstrap,
min_samples_leaf, seed
Show feature importance; per-tree votes as
predict_proba
Gaussian Naive Bayes
var_smoothing, class priors (empirical / uniform)
Show per-class Gaussians per feature
Parity requirement: a 'Parity test' button trains the same configuration with scikit-learn in Pyodide and with the native
engine, and shows both accuracies on the same split. They must agree within a stated tolerance (trees and NB
near-identical, forests within sampling noise). Parity tests also run in CI against golden values.
5.2 Python user code contract (Worker B, Pyodide)
The user pastes Python into the editor. The platform defines the contract below and shows it as the editor's starter
template:
 # REQUIRED -----------------------------------------------------------
def build_model(params: dict):
    """Return an object with fit(X, y) and predict(X). predict_proba(X) is optional."""
# OPTIONAL -----------------------------------------------------------
PARAMS = {   # rendered as sliders / dropdowns in the Tuning panel
    "k":       {"type": "int",    "min": 1,  "max": 51, "default": 5},
    "weights": {"type": "choice", "options": ["uniform", "distance"], "default": "distance"},
}
def preprocess(X):      # applied identically before fit and before every predict
    return X
# PROVIDED BY THE PLATFORM (read-only globals) -----------------------
# CLASSES   = ["Move-Forward", "Slight-Right-Turn", "Sharp-Right-Turn", "Slight-Left-Turn"]
# FEATURES  = names of the selected features, N_FEATURES = len(FEATURES)
# X is a float64 numpy array (n_samples, n_features); y is an int array with values 0..3
# Example the user could paste: KNN with scaling
PARAMS = {"k": {"type": "int", "min": 1, "max": 51, "default": 5}}
def build_model(params):
    from sklearn.neighbors import KNeighborsClassifier
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    return make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=params["k"]))
Platform behaviour: call model.fit(preprocess(X_train), y_train), then in simulation call
model.predict(preprocess(x[None, :]))[0] once per robot per control tick (batched across robots in one call



---
## Page 6

SonarLab - Antigravity application specification
Page 6
to cut overhead). Measure and display per-call latency. If a model is too slow for the control rate, the robot holds its last
action and the HUD shows 'late decision' (this is realistic and gets logged).
5.3 JavaScript user code contract (Worker C)
 export const PARAMS = { k: { type: "int", min: 1, max: 31, default: 3 } };
export function createModel(params) {
  let centroids = [];                       // example: nearest-centroid classifier
  return {
    fit(X, y) {                             // X: number[][], y: number[] (0..3)
      const sum = {}, cnt = {};
      X.forEach((x, i) => {
        sum[y[i]] ??= x.map(() => 0); cnt[y[i]] = (cnt[y[i]] ?? 0) + 1;
        x.forEach((v, j) => (sum[y[i]][j] += v));
      });
      centroids = Object.keys(sum).map(c => ({ c: +c, m: sum[c].map(v => v / cnt[c]) }));
    },
    predict(x) {                            // x: number[] -> class index 0..3
      let best = 0, bd = Infinity;
      for (const { c, m } of centroids) {
        const d = m.reduce((s, v, j) => s + (v - x[j]) ** 2, 0);
        if (d < bd) { bd = d; best = c; }
      }
      return best;
    },
  };
}
5.4 Sandbox and error handling
  Each run executes in a dedicated Worker; a watchdog terminates it after the training timeout (default 60 s) or a
per-predict timeout (default 50 ms), then shows a readable error.
 Python tracebacks and JS errors are shown in a console panel with line numbers mapped to the editor.
 Validate the contract before running: missing build_model/createModel, predict returning a value outside 0..3, NaN
outputs, wrong output length.
 Pyodide loading UI: progress bar, 'first load downloads tens of MB, cached afterwards', and a clear message if the
user is offline.
 Package allow-list for Pyodide: numpy, scipy, pandas, scikit-learn. Others (for example xgboost, lightgbm) only if
available as Pyodide packages; otherwise show a clear 'not available in browser' message.
5.5 Bringing in models trained elsewhere (optional, Phase 8)
  ONNX import: users train in their own notebook, export with skl2onnx or similar, upload the .onnx file; the app runs it
with onnxruntime-web (WASM). Works for trees, forests, KNN, NB and small neural nets.
 Pickle/joblib import is discouraged: it only works if the scikit-learn version matches the one in Pyodide and
executes arbitrary code on load. If implemented, hide it behind a warning.
6. Simulator specification
6.1 Coordinates, time and determinism
  World units are metres, +x right, +y up, theta counter-clockwise (so a right turn means negative angular velocity).
Canvas rendering flips y.
 Fixed physics step dt = 1/60 s using an accumulator inside requestAnimationFrame so speed is independent of
display refresh rate. Speed multiplier 0.25x to 16x. Headless benchmark mode runs without rendering as fast as
possible in a worker.
 Seeded PRNG (mulberry32) for sensor noise, dropout, start jitter and slip. State = (seed, tick) fully determines the
run.
 Pause, single-step, restart-same-seed, and 'record and replay' of a run from its logged telemetry.
6.2 Robot model



---
## Page 7

SonarLab - Antigravity application specification
Page 7
Parameter
Default
Notes
Body radius
0.25 m
Collision circle; configurable
Max linear speed v_max
0.5 m/s
Actions are clipped to this
Max angular speed w_max
1.5 rad/s
Acceleration limits
1.0 m/s^2, 4.0 rad/s^2
First-order smoothing so turns are not instantaneous
Wheel slip noise
0.0 (off)
Gaussian multiplicative noise on v and w for robustness
sweeps
Control rate
10 Hz (range 2-30)
One model decision per control tick; action held between
ticks
6.3 Ultrasonic sensor model
  24 sensors at 15 degree increments over 360 degrees, mounted on the body circle. Sensor index to angle mapping
must be identical to the dataset convention found in Section 3.1.
 Each reading = distance of the nearest wall hit along the beam. Beam cone is modelled as a centre ray plus optional
+/- cone half-angle rays (default 3 rays, half-angle 10 degrees); the reading is the minimum, as real ultrasonic
sensors report the closest echo.
 Range limits: min 0.05 m, max = the maximum value seen in the UCI data (verify, about 5 m). Beyond max, return
max.
 Noise: Gaussian with sigma = sigma0 + sigma1 x distance (defaults 0.005 m and 0.01). Dropout probability p_drop
(default 0.01) returns max range. Grazing-angle miss: if the incidence angle is above about 65 degrees, return max
range with probability rising towards 1.
 All parameters live in a Sensor Model panel with a 'Match UCI statistics' helper: it compares histograms of simulated
readings (in a reference run) to UCI readings so the user can tune the sim towards the real data.
6.4 Arenas
 Arena
Purpose
A1 Rectangle room
Baseline. Corners are all right turns for a clockwise wall-follower with the wall on the left
(matches the dataset's classes).
A2 Chamfered / octagon room
Obtuse corners: tests Slight-Right vs Sharp-Right decisions.
A3 Room with pillars
Obstacles away from the wall; tests whether the model is distracted by the 24-ring's side
readings.
A4 L-shaped room
Contains a reflex corner needing a left turn. The dataset has no Sharp-Left class, so this is
an out-of-distribution stress test. Label it clearly.
A5 Corridor loop
Narrow passages; high sensitivity to the front reading.
A6 Custom
Polygon editor: click to draw walls, drag to edit, set start pose; saved in IndexedDB and in the
share URL.
Direction of travel: the dataset robot follows the wall clockwise, so for the default arenas the wall is on the robot's left.
Starting poses place the robot near the left wall.
6.5 Action table, lap logic and termination
 Class
Default v (m/s)
Default w (rad/s)
Move-Forward
0.35
0.0
Slight-Right-Turn
0.25
-0.35
Sharp-Right-Turn
0.05
-1.0
Slight-Left-Turn
0.25
+0.35
 The action table is user-editable (4 rows, sliders) and part of the experiment config.



---
## Page 8

SonarLab - Antigravity application specification
Page 8
 Calibration gate (must pass before any model is judged): a hand-written expert controller that picks among
exactly these four discrete actions must complete 2 laps on A1 with zero collisions. If it cannot, the action table is
wrong, not the ML model. The app has a 'Calibrate action table' button that runs this check.
 Lap counting: accumulated signed angle of the robot around the arena centroid (winding angle); 2 laps = 4 pi radians.
 Collision: robot circle intersects any wall segment. Run ends as 'crashed' with the pose and tick recorded. Other end
states: 'success' (2 laps), 'timeout' (default 300 simulated seconds), 'stuck' (displacement under 0.3 m over 20 s).
6.6 Sim-generated data and DAgger (closes the domain gap)
An expert labeller (hand-written PD wall follower in core/policy/expert.ts, converted to the four discrete classes) is used
only to generate labels, never to drive a robot being evaluated.
  Generate: the expert drives the sim with noise and random perturbations; every tick logs (24 raw readings, expert
class). This produces a simulator-native dataset in the same format as UCI.
 DAgger loop (iterations 1-5): train the selected model, let the learner drive, relabel every visited state with the
expert class, append to the dataset, retrain. This visits the off-nominal states a plain imitation model never sees.
 Training source selector: UCI | Sim-generated | Mixed (with a mixing ratio slider). Report which source each result
used.
 Example expert rule to start from (Antigravity should tune it using the calibration gate): if front reading below 0.6 m
then Sharp-Right; else if left distance above target + tolerance then Slight-Left; else if left distance below target -
tolerance then Slight-Right; else Move-Forward.
6.7 Visualisation and HUD
  Arena canvas: walls, robot body with heading, the 24 rays coloured by distance (near = red), robot colour by current
predicted class (4 fixed colours), fading trail, crash markers.
 HUD per selected robot: 24-bar live sensor chart with the selected features highlighted, predicted class with
probability bars (if predict_proba exists), decision-latency readout, rolling decision timeline strip, current (v, w).
 Multi-robot comparison: up to 8 robots run simultaneously in the same arena and same seed, each bound to a
different model slot (for example DT-24, DT-4, DT-2, KNN-4 ...). Robots do not collide with each other (ghost mode)
and are labelled and colour-coded. This is the headline demo of RQ1-RQ2.
 Perturbation controls (noise, dropout, start-pose jitter, slip) applied live to all robots.
7. Application screens
 Screen
What it contains
Key interactions
1. Home / Project
Experiment list, import/export, sample experiments (the 12 core
models preconfigured)
New experiment, duplicate, load shared
URL
2. Data Lab
Dataset loader, stats, class balance, polar mean plots, sensor
correlation heat map, label time series, derive-and-validate tool
Switch dataset, upload CSV, choose split
type and seed
3. Sensors and
Features
Robot top view with 24 clickable sensors; presets 24 / 4 / 2;
PCA-k slider with explained-variance curve; greedy forward
selection results as a polar importance plot
Click sensors to build custom subset;
compare configs side by side
4. Model Studio
Left: algorithm picker with hyperparameter form OR code editor
(Python / JS tabs, templates, PARAMS panel). Right: Train
button, console, live training log, CV progress
Tune, train, retrain, save as a named
model slot (for example 'RF-4-d8')
5. Evaluation
Accuracy, macro-F1, per-class table, confusion matrix, CV box
plots, learning curve, feature importance, latency and size, parity
test
Compare any two slots; switch random-CV
vs time-block split
6. Simulator
Arena, robots per slot, HUD, controls (play, pause, step, speed,
seed, arena, noise), action-table editor, sensor-model panel,
calibration button
Drag robot to set start pose, assign slots
to robots, record and replay
7. Benchmark
Headless batch runs: slots x arenas x seeds x noise levels;
results heat map (sensor config rows, algorithm columns), CSV
export; open-loop vs closed-loop scatter
Run, cancel, resume; confidence intervals
over seeds



---
## Page 9

SonarLab - Antigravity application specification
Page 9
Screen
What it contains
Key interactions
8. Export and Share
JSON experiment bundle, Python script that reproduces the
training, C header for tree / forest / KNN (embedded targets),
shareable URL hash, results figures as PNG/SVG for the report
Copy, download, import
Design: dark lab-instrument theme, desktop first (the simulator needs width), usable read-only on mobile. Persistent left
nav, a global 'active experiment' indicator, empty states with one-click sample data, and a first-run guided tour of 5 steps
(load data, pick features, train, simulate, compare).
8. Core data model (TypeScript)
 type ClassId = 0 | 1 | 2 | 3;   // 0 Move-Forward, 1 Slight-Right, 2 Sharp-Right, 3 Slight-Left
interface Dataset { id: string; source: 'uci' | 'sim' | 'mixed' | 'upload';
  X24: Float64Array; y: Uint8Array; rows: number; sensorAnglesDeg: number[]; }
interface FeatureConfig { id: string; kind: 'raw24' | 'arc4' | 'arc2' | 'pca' | 'selected' | 'custom';
  sensorIdx?: number[]; k?: number; arcs?: { name: string; fromDeg: number; toDeg: number }[]; }
interface ModelSpec { id: string; name: string; engine: 'native' | 'pyodide' | 'js';
  algo?: 'tree' | 'knn' | 'forest' | 'nb'; params: Record<string, number | string | boolean>;
  code?: string; featureConfig: FeatureConfig; trainSource: Dataset['source']; seed: number; }
interface TrainedModel { spec: ModelSpec; metrics: EvalMetrics; predict(batch: number[][]): Promise<ClassId[]>;
  predictProba?(batch: number[][]): Promise<number[][]>; latencyMs: { p50: number; p95: number }; }
interface ActionTable { v: [number, number, number, number]; w: [number, number, number, number]; }
interface RunConfig { arenaId: string; seed: number; controlHz: number; sensorModel: SensorModel;
  actionTable: ActionTable; robots: { slotId: string; start?: Pose }[]; shield: boolean; }
interface RunResult { outcome: 'success' | 'crashed' | 'timeout' | 'stuck'; laps: number; collisions: number;
  meanWallErr: number; durationSim: number; switchRate: number; telemetry: TelemetryFrame[]; }
9. Performance, testing and quality
9.1 Performance budget
  Simulator: 8 robots x 24 rays x 3 cone rays against up to 200 wall segments at 60 fps on a mid-range laptop. Use
spatial pruning (bounding boxes) only if profiling shows it is needed.
 Decision loop: native models answer in under 1 ms per sample. For Pyodide models, batch all robots into one predict
call per control tick.
 Benchmark mode: runs in Web Workers (one per CPU core, max 4) with progress and cancellation.
 Landing page under 300 KB gzipped JS; Pyodide, Monaco, charts and the simulator are dynamically imported.
9.2 Test plan
 Area
Tests
Geometry
Ray-segment intersection (hit, miss, parallel, endpoint), circle-segment collision, winding-angle lap counter
Kinematics
Straight line, pure rotation, arc radius = v / w; acceleration limiting
Determinism
Same seed gives byte-identical telemetry; different seed differs only through noise sources
Dataset
Parser row counts, derived 4/2 vs shipped files within tolerance, split sizes, no row appears in both train
and test
ML parity
Native vs scikit-learn (Pyodide) on identical splits; golden accuracies for the 12 core models
Leakage
Scaler/PCA fitted inside folds only (test by corrupting the held-out fold and asserting training output is
unchanged)
Sandbox
Infinite loop is killed by watchdog; bad contract gives readable error; main thread stays responsive
Calibration gate
Expert with 4 discrete actions completes 2 laps in A1 with zero collisions at default noise
E2E (Playwright)
Load data, train DT-24, open simulator, run 30 s, see results table; paste KNN Python, train, simulate



---
## Page 10

SonarLab - Antigravity application specification
Page 10
10. Vercel deployment
  Create a GitHub repository; first commit contains the Next.js scaffold. In Vercel: Add New Project -> Import Git
Repository -> Framework Preset: Next.js. Every branch gets a preview URL; main deploys to production.
 Set output: 'export' in next.config (static export) and use no API routes, middleware or server actions. Build
command next build, output directory out (Vercel detects this).
 Web Workers: create with new Worker(new URL('./x.worker.ts', import.meta.url)) so the bundler
emits them as static assets.
 Pyodide: load from the official jsDelivr CDN with a pinned version (check pyodide.org for a current stable release),
inside the Python worker. No self-hosting needed. SharedArrayBuffer is not required, so no COOP/COEP headers
are needed.
 If you add a Content-Security-Policy in vercel.json, allow cdn.jsdelivr.net for scripts/wasm and include
'wasm-unsafe-eval', plus worker-src 'self' blob:.
 Cache headers: long-lived immutable caching for hashed assets; /public/data files can be cached for a day.
 Share links: encode experiment config (not datasets) in the URL hash with compression; no server storage needed.
Optional later: Vercel Blob or KV to store shared experiments.
 Pre-release checklist: Lighthouse performance above 85 on landing, no console errors, works in latest Chrome, Edge
and Firefox, simulator tab does not freeze when Pyodide loads, offline message appears when the CDN is
unreachable.
11. Phased build plan for Antigravity
Each phase: paste the prompt, let the agent produce its plan, review the plan, approve, then verify the acceptance
criteria yourself before the next phase. Keep each phase in its own branch and merge only when its Vercel preview
works.
Phase 0 - Scaffold, tooling and first deploy
Goal. A deployed empty shell with the full toolchain, so every later phase ships continuously.
Deliverables
  Next.js + TypeScript + Tailwind + shadcn/ui project with the folder layout of Section 4.2
 ESLint, Prettier, Vitest, Playwright installed; GitHub Actions running lint + unit tests
 Left-nav shell with the 8 routes as placeholders; dark theme; docs/SPEC added
 Static export configured; deployed to Vercel
Acceptance criteria (agent must demonstrate each before moving on)
  npm run build produces a static out/ directory
 Vercel production URL loads and navigates all routes
 CI is green
Prompt to paste into Antigravity
 Read docs/SPEC (SonarLab). Do Phase 0 only. Create the Next.js (App Router, TypeScript, Tailwind, shadcn/ui)
project with static export, the folder layout from Section 4.2, eslint/prettier/vitest/playwright, a GitHub
Actions workflow, and placeholder pages for the 8 routes with a left nav and dark theme. Produce an
implementation plan artifact first and wait for my approval. Do not implement later phases.
Phase 1 - Dataset layer and Data Lab
Goal. Load, validate and visualise the UCI data and the 24 to 4 to 2 derivations.
Deliverables
  Parsers, typed arrays, derive.ts with configurable arcs, validate.ts
 Both split types (stratified k-fold and time-ordered block)
 Data Lab page with the charts listed in Section 3.1
 CSV upload with column mapping



---
## Page 11

SonarLab - Antigravity application specification
Page 11
Acceptance criteria (agent must demonstrate each before moving on)
  Row counts and class counts match the UCI documentation
 Derived 4/2 features compared to shipped files with a visible difference report
 Unit tests for parser, derive and splits (no train/test overlap)
Prompt to paste into Antigravity
 Do Phase 1 of docs/SPEC. Implement core/dataset (parse, derive, split, validate) and the Data Lab page.
Download the three UCI wall-following files into public/data (I will confirm the sources; if you cannot
download, stop and tell me which files to place there). Show class balance, per-sensor box plots,
polar mean plot per class, 24x24 correlation heat map and label time series. Add unit tests.
Phase 2 - Native ML engine, features and evaluation
Goal. Four algorithms, feature configurations and a proper evaluation page, all in a Web Worker.
Deliverables
  tree.ts, knn.ts, forest.ts, naivebayes.ts with seeds; scaler, PCA (fitted per fold), greedy forward selection
 cv.ts, metrics.ts (accuracy, macro-F1, per-class, confusion matrix, latency)
 Sensors and Features page (sensor ring picker, PCA curve) and Model Studio (built-in algorithm form) and
Evaluation page
 Named model slots saved to IndexedDB
Acceptance criteria (agent must demonstrate each before moving on)
  All 12 core combinations train and evaluate from the UI
 Leakage test passes
 Accuracy table is exportable as CSV
 UI stays responsive during 10-fold CV (work is in the worker with a progress bar)
Prompt to paste into Antigravity
 Do Phase 2 of docs/SPEC. Implement the native ML engine in TypeScript on typed arrays inside a Web Worker:
Decision Tree (CART), KNN, Random Forest, Gaussian Naive Bayes, plus scaler, PCA and greedy sensor selection.
Fit all preprocessing inside folds only and write the leakage test. Build the Sensors and Features, Model
Studio (built-in algorithms only) and Evaluation pages. Provide a results table for 24/4/2 x 4 algorithms.
Phase 3 - Simulator core
Goal. A deterministic 2D robot and sensor simulator you can drive by keyboard.
Deliverables
  world.ts, robot.ts (differential drive + acceleration limits), sensors.ts (24 rays, cone, noise, dropout, grazing miss),
collision.ts, laps.ts, rng.ts, loop.ts
 Arenas A1-A5 and the polygon editor for A6
 Simulator page with canvas, ray rendering, manual keyboard drive, speed controls, seed, pause and step
Acceptance criteria (agent must demonstrate each before moving on)
  Kinematic and geometry unit tests pass
 Same seed reproduces identical telemetry
 Sensor ring readings visibly sane when driving by keyboard (rays shorten near walls)
 60 fps with 1 robot in A3 on a normal laptop
Prompt to paste into Antigravity
 Do Phase 3 of docs/SPEC. Build core/sim and the Simulator page. Fixed-step physics with an accumulator,
differential-drive robot with acceleration limits, 24-ray ultrasonic sensors with cone, noise, dropout and
grazing-angle miss, arenas A1-A5, collision and lap detection (winding angle), seeded RNG. Add manual keyboard
driving and write unit tests for geometry, kinematics and determinism. No ML in this phase.
Phase 4 - Policy runtime: the trained model drives the robot
Goal. Close the loop. Selected model slots control robots, with the action table and calibration gate.
Deliverables



---
## Page 12

SonarLab - Antigravity application specification
Page 12
 policy.ts interface, runtime.ts (sense, features, preprocess, predict, action table, physics)
 Action table editor; expert.ts; Calibrate button implementing the calibration gate
 Multi-robot mode (up to 8 slots, ghost collisions), HUD with live sensor bars, class colours, probability bars, decision
timeline, latency
 Run results (outcome, laps, collisions, wall error, switch rate) saved per run
Acceptance criteria (agent must demonstrate each before moving on)
  Calibration gate passes with default action table
 A DT-24 model trained on UCI drives a robot, and results are logged (even if it crashes - that is data)
 Disabling every code path other than model.predict is verified by a test that swaps in a constant-class model and
sees the robot obey it
 Eight robots with different slots run simultaneously
Prompt to paste into Antigravity
 Do Phase 4 of docs/SPEC. Implement the policy runtime so that robot actions come ONLY from the selected
model slot's predict output through the editable action table. Add the expert controller used for the
calibration gate (2 laps in A1, zero collisions with 4 discrete actions) and the 'Calibrate action table'
button. Add multi-robot mode with ghost collisions, the HUD from Section 6.7, and per-run result storage.
Add a test: a model that always predicts Sharp-Right must make the robot spin/turn right and nothing else.
Phase 5 - Paste your own code (Python and JavaScript)
Goal. Monaco editor, contract validation, Pyodide worker, JS worker, tuning panel, templates.
Deliverables
  py.worker.ts with lazy Pyodide + scikit-learn loading, js.worker.ts, contract.ts validator
 Editor UI with Python/JS tabs, templates (KNN, RF, NB, nearest-centroid, small MLP), PARAMS to auto-generated
tuning controls
 Watchdog timeouts, error console with line numbers, batch predict for multi-robot
 Parity test button (native vs scikit-learn)
Acceptance criteria (agent must demonstrate each before moving on)
  Pasted scikit-learn KNN trains, evaluates and drives a robot in the simulator
 Pasted JS nearest-centroid does the same
 An infinite loop is terminated by the watchdog and the UI stays responsive
 Changing a PARAMS slider and retraining updates results and the simulation robot's behaviour
Prompt to paste into Antigravity
 Do Phase 5 of docs/SPEC. Implement the Python (Pyodide, pinned version, lazy loaded in a Web Worker) and
JavaScript user-code contracts from Section 5, with contract validation, watchdog timeouts, an error console,
auto-generated tuning controls from PARAMS, templates, and batched predict for multi-robot simulation.
Add the parity test between native and scikit-learn models. User code must never run on the main thread.
Phase 6 - Benchmark, sim-generated data, DAgger and robustness
Goal. Turn the app into a research instrument that can answer RQ1-RQ4.
Deliverables
  Headless benchmark workers: slots x arenas x seeds x noise grid with progress, cancel and CSV export
 Sim data generation with the expert, DAgger loop (1-5 iterations), training-source selector (UCI / Sim / Mixed)
 Benchmark page: heat map (config x algorithm), open-loop vs closed-loop scatter, crash heat maps, confidence
intervals
 Robustness sweeps over noise, dropout, jitter and slip
Acceptance criteria (agent must demonstrate each before moving on)
  12 core models benchmarked over at least 20 seeds in A1-A3 with a results CSV
 DAgger improves closed-loop success of at least one model versus UCI-only training (report honestly if it does not)
 Re-running a benchmark with the same seeds reproduces identical numbers



---
## Page 13

SonarLab - Antigravity application specification
Page 13
Prompt to paste into Antigravity
 Do Phase 6 of docs/SPEC. Build the headless benchmark runner in Web Workers (progress, cancel, CSV export),
the sim-data generator and DAgger loop (expert only labels; learner drives), the training-source selector
and the Benchmark page with a config x algorithm heat map and open-loop vs closed-loop scatter.
Phase 7 - Export, share and report figures
Goal. Make results portable and report-ready, including embedded deployment.
Deliverables
  Experiment bundle export/import (JSON), URL-hash share link, Python reproduction script
 C header export: decision tree as if/else, random forest as arrays of trees, KNN as const arrays, Naive Bayes as
const means/variances (target: ARM Cortex-M / AVR, no dynamic memory)
 Figure export (PNG/SVG): confusion matrices, accuracy tables, sensor importance polar plot, trajectories
Acceptance criteria (agent must demonstrate each before moving on)
  Round trip: export then import reproduces identical predictions
 Exported C code compiled on a PC and compared against the TypeScript predictions on 1000 samples gives 100%
agreement
 All report figures downloadable at print resolution
Prompt to paste into Antigravity
 Do Phase 7 of docs/SPEC. Implement experiment bundle export/import, URL-hash sharing, a Python reproduction
script generator and C-header export for the four native algorithms (static arrays, no malloc). Add a test
that compiles the generated C with gcc and compares predictions with the TypeScript model on 1000 samples.
Add figure export for all charts.
Phase 8 - Hardening, optional ONNX import, final release
Goal. Make it robust and presentable.
Deliverables
  Playwright e2e suite from Section 9.2; accessibility pass (keyboard, contrast); error boundaries and offline messages
 Optional: onnxruntime-web import of .onnx models
 Guided tour, README with screenshots, sample experiments preloaded, final Vercel production deploy
Acceptance criteria (agent must demonstrate each before moving on)
  E2E suite green in CI
 Lighthouse performance above 85 on landing
 A new user can reproduce the headline comparison in under 5 minutes by following the tour
Prompt to paste into Antigravity
 Do Phase 8 of docs/SPEC. Add the Playwright e2e suite, accessibility fixes, error boundaries and offline
handling, the 5-step guided tour, README with screenshots and preloaded sample experiments. Optionally add
ONNX import via onnxruntime-web. Prepare the production deployment checklist from Section 10.
12. Risks and mitigations
 Risk
Impact
Mitigation
Sim sensors differ from the real UCI
robot (domain gap)
High-accuracy models crash in
sim
Sensor Model panel with 'Match UCI statistics',
sim-generated data, DAgger, report open-loop vs
closed-loop
Dataset rows are consecutive, so
random CV is optimistic
Inflated accuracy
Time-ordered block split reported beside random CV
Class imbalance (Slight-Left is rare)
High accuracy but poor minority
recall
Macro-F1, per-class recall, class weights, stratification
Pyodide first load is heavy (tens of
MB)
Slow first experience
Lazy load, progress UI, native engine for core use, browser
caching



---
## Page 14

SonarLab - Antigravity application specification
Page 14
Risk
Impact
Mitigation
Slow user model cannot keep up with
control rate
Robot acts on stale decisions
Hold-last-action policy, 'late decision' flag, per-call latency
shown and logged
Infinite loops in pasted code
Frozen tab
Workers + watchdog termination
Action table mis-tuned
All models appear bad
Calibration gate before any evaluation
Dataset has no Sharp-Left class
Cannot turn left around reflex
corners
Default arenas need right turns only; A4 is labelled
out-of-distribution
Scope creep
Project never finishes
Phases 0-5 are the MVP that already satisfies the stated
goal; 6-8 are the research extension
13. Deliverables checklist and master prompt
13.1 What the finished project must produce for your report
  Table: accuracy and macro-F1 for 3 sensor configs x 4 algorithms (random CV and time-block split), compared with
the reference paper's reported results.
 Confusion matrices for the best and worst models; sensor importance polar plot answering 'which angles matter'.
 PCA explained-variance curve and the comparison PCA-k vs physical 4/2 sensors vs greedy-selected sensors.
 Closed-loop table: success rate, collisions, wall-distance error and jitter for each model over many seeds; open-loop
vs closed-loop scatter.
 Robustness curves versus noise and dropout; one clear conclusion on how many sensors are enough.
 A live Vercel URL, a short screen recording of 8 robots racing with different models, and the repo.
13.2 Master prompt (send this first, before any phase prompt)
 You are building SonarLab, a static web app (Next.js + TypeScript, deployed on Vercel) described in docs/SPEC.
Rules: (1) read the whole spec first; (2) work one phase at a time and stop at the end of each phase;
(3) before coding a phase, post an implementation plan artifact and wait for my approval; (4) follow the
non-negotiable rules in Section 1.4 - especially that robot actions come only from the selected model's
predict output, no backend, no data leakage, deterministic seeds, user code only in Web Workers;
(5) write tests listed in the phase's acceptance criteria and show them passing; (6) when a fact about the
UCI dataset or a library version is needed, verify it from the official source instead of guessing, and tell
me what you could not verify; (7) never silently change the architecture - propose changes and wait.
Start with Phase 0.
Items in this document marked 'verify' (dataset class counts, sensor arc definitions, sensor-index convention, sensor maximum range,
Pyodide version, Antigravity rules-file location) are deliberately left for the agent and you to confirm from official sources.

