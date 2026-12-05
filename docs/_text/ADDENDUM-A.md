# Extracted from docs/ADDENDUM-A.pdf


---
## Page 1

SonarLab - Addendum A
Page 1
SonarLab - Addendum A
Paper-faithful final model, a 28-model comparison study, and a straight answer on
Colab and Hugging Face
Read this together with the main SonarLab specification. Where the two disagree, this
addendum wins.
Your request
Where it is handled
Short answer
Main final model = the reference
paper's model
Sections 1-2, Phase 2B
The paper's final model is KNN + Condensed Nearest Neighbor
set reduction + attribute selection. Specified step by step, with
its published numbers as reproduction targets.
Train at least 20 models on
different algorithms
Sections 3-5, Phases 2C
and 6B
A zoo of 28 algorithms in 9 families, a fair-comparison protocol,
statistical tests, and an impact analysis that ranks them on
accuracy, speed, memory, robustness and closed-loop driving.
Connect Google Colab and
Hugging Face for real-time
training
Section 6, optional Phase 9
Possible in part, but not as a clean 'real-time connection' to Colab.
A ComputeBackend interface is added now so cloud becomes
a plug-in later; build it after the base work.
Two findings from reading the paper that change the plan
1) The paper's own Table 2 shows the decision tree (J48) beating KNN on accuracy; the improved KNN is a speed and memory
contribution, not an accuracy win. So the project story is 'how good is the paper's compact model against 28 alternatives', judged on
several axes, not on accuracy alone. 2) The paper evaluates the reduced KNN on the original full files, which contain the reduced
training set. That makes its numbers optimistic; the app must reproduce them and show the strict version beside them.



---
## Page 2

SonarLab - Addendum A
Page 2
1. What the reference paper actually did
Source read for this addendum: S. Madi and R. Baba-Ali, Comparison of Classification Techniques for Wall Following
Robot Navigation and Improvements to the KNN Algorithm, CS and IT (CSCP), 2019, pp. 73-87, which is the extended
version of the AISI 2018 paper you named. Check the 2018 conference version for any differences before citing
numbers in your report.
1.1 Method
 Item
What the paper states
Data
UCI wall-following data, 5456 examples in three files (2, 4 and 24 sensor attributes), four classes (move
forward, slight right, sharp right, slight left). Collected with a SCITOS G5 over four rounds of the room at
nine samples per second.
Baselines (WEKA)
J48 (C4.5 decision tree), SMO (SVM), JRipper (rules), neural network (MLP), Naive Bayes, KNN. Accuracy
by cross-validation (fold count not stated in the text I read; WEKA's default is 10, so treat 10 as the
assumption).
Final model
KNN improved by two steps: (1) set reduction with Condensed Nearest Neighbor (CNN), implemented
by the authors in Java; (2) attribute selection with a WEKA option that scores attribute subsets by individual
predictive power and mutual redundancy, searched by greedy hill climbing with backtracking.
Order of steps
CNN first on all attributes; then attribute selection is applied to the CNN-reduced file (the paper says the
reduced dataset 'was modified to include' the selected attributes).
Reduction achieved
169 of 5456 rows (2-sensor), 369 (4-sensor), 952 (24-sensor): 97%, 93% and 82% smaller.
Attributes kept
2 of 4 (4-sensor file) and 7 of 24 (24-sensor file). The text I read does not say which sensors; the app must
discover them.
Test protocol for
reduced KNN
The reduced file is the training set; the original full file is the test set. Baselines in Table 2 use
cross-validation.
Value of k
Not stated in the text I read. WEKA's IBk classifier defaults to k = 1, so k = 1 is the reproduction
assumption; verify, and let the app also search k.
1.2 Published numbers (reproduction targets)
Table 2 - baseline accuracy (%), cross-validation
 Classifier
2-sensor
4-sensor
24-sensor
Decision tree J48
100.0
100.0
99.60
JRipper
99.90
99.90
98.80
KNN
98.80
97.20
88.17
Neural network
91.83
97.47
87.92
Naive Bayes
90.50
89.10
52.40
SMO (SVM)
77.20
77.30
71.40
Tables 3 and 5 - the paper's KNN variants, accuracy (%)
 Variant
2-sensor
4-sensor
24-sensor
KNN, original file
98.80
97.20
88.17
KNN + CNN set reduction
97.58 (169 rows)
96.04 (369 rows)
90.52 (952 rows)
KNN + CNN + attribute selection
not reported
98.69 (2 of 4 attrs)
92.57 (7 of 24 attrs)
Test-time speed-up after CNN (WEKA)
about 19x
about 9x
about 3x
Test-time speed-up after attribute selection
not reported
about 12x
about 8x
WEKA timings are machine specific, so the app reproduces relative speed-ups, not seconds.
1.3 Why the paper's numbers need a strict companion



---
## Page 3

SonarLab - Addendum A
Page 3
 Self-hits. With k = 1 each reduced-set point is its own nearest neighbour, so it is always classified correctly when the
full file is the test set. That alone guarantees roughly |S|/n correct rows: about 17% of the 24-sensor test file (952 of
5456) and about 3% of the 2-sensor file. The paper's reduced-KNN accuracies are therefore optimistic.
 Temporal leakage. Rows are consecutive readings taken nine times per second, so random cross-validation puts
near-identical neighbours in train and test. The 100% J48 results on the 2- and 4-sensor files are very likely helped by
this. The time-ordered block split in the main spec exposes how much.
 Conclusion for the app: every model is reported under three protocols (Section 2.4). The paper's protocol is
reproduced faithfully, and the strict protocols are what the final claims rest on.
2. The final model: PaperKNN (exact specification)
Raw ring
24 / 4 / 2 sensors
5456 rows
Normalise
 min-max on
training data
Step 1: CNN
 set reduction
5456 -> ~952 (24 sensors)
Step 2: CFS
attribute selection
24 -> ~7 (24 sensors)
Step 3: KNN
on reduced set
and kept attributes
Order matters: the paper condenses first (all attributes), then selects attributes on the reduced set.
CNN here = Condensed Nearest Neighbor (Hart, 1968), NOT a convolutional neural network.
2.1 Algorithm
 PaperKNN.fit(T, y, seed, k, selector="cfs-bestfirst", order="paper"):
    1. scaler = MinMax().fit(T)                       # IBk normalises attributes by default
    2. S, yS  = condensed_nearest_neighbor(scaler(T), y, seed)     # Hart 1968, all attributes
    3. A      = attribute_select(S, yS)                # CFS merit, best-first search
    4. model  = KNN(k, euclidean).fit(S[:, A], yS)
PaperKNN.predict(x):  KNN vote of scaler(x)[A] against the stored reduced set
condensed_nearest_neighbor(T, y, seed):                # Hart's CNN
    S = { one random sample }                          # seeded
    repeat
        changed = False
        for each x in T in a seeded random order:
            if 1-NN(S, x) misclassifies x:  S.add(x);  changed = True
    until not changed
    return S                                           # consistent subset; size depends on the order
attribute_select(S, yS):                               # WEKA CfsSubsetEval + BestFirst analogue
    merit(A) = |A| * mean_rcf / sqrt(|A| + |A| * (|A|-1) * mean_rff)
        rcf = correlation attribute-class,  rff = correlation attribute-attribute
        correlation = symmetrical uncertainty on supervised-discretised (Fayyad-Irani MDL) attributes
    best-first FORWARD search with backtracking over subsets; stop after 5 consecutive
    expansions that do not improve the best merit
Naming trap for the agent
In this paper and in this project CNN means Condensed Nearest Neighbor. It is not a convolutional neural network. Put this
sentence in code comments, the UI tooltip and the report glossary.
2.2 Implementation requirements
  Native TypeScript (Worker A) in core/ml/paperknn.ts, core/ml/cnn.ts, core/features/cfs.ts, with
MDL discretisation in core/features/discretize.ts. Use typed arrays; KNN brute force is fine at this size.
 Every stage is a separate, testable function and a visible step in the UI, with sizes shown after each stage (rows and
attributes), the kept sensor indices, and which sensor angles they are on the polar plot.
 Ablations built in: KNN alone; KNN + CNN only; KNN + attribute selection only; the paper order (CNN then select)
versus the reverse order; other condensing methods (Wilson ENN editing, then CNN) and other selectors
(mutual-information filter, wrapper forward selection, RFE) as clearly labelled extras. A k search over {1, 3, 5, 7, 9,
11} with k = 1 kept as the paper-faithful default.
 Seeds: CNN's result depends on sample order, so report mean and spread of subset size and accuracy over at least
20 seeds, plus the single paper-default seed.



---
## Page 4

SonarLab - Addendum A
Page 4
 Closed loop: PaperKNN is the pinned champion slot in the simulator; the stored reduced set and kept attributes are
what runs at every control tick.
2.3 Reproduction report page
  A table of paper value, our value, delta and a pass/warn flag for every number in Section 1.2 (baselines under 10-fold
stratified cross-validation, paper protocol for the reduced KNN).
 Suggested tolerances (the agent should confirm them with you): baseline accuracy within 3 points; reduced-set sizes
within a factor of 2 of 169, 369, 952; attributes kept about 2 of 4 and about 5 to 9 of 24; speed-up ratios same order of
magnitude. Naive Bayes on 24 sensors should land far below the other methods, as the paper's 52% does.
 An explanation panel for each mismatch (WEKA versus own implementation, fold assignment, CNN ordering,
discretisation details, unknown k). A mismatch is a finding, not a failure.
2.4 Three evaluation protocols (every model, every config)
 Protocol
Definition
Purpose
P1 Paper
Baselines: stratified 10-fold CV. Reduced KNN: fit on the whole file, test
on the whole original file (as the paper states).
Reproduce published numbers.
P2 Strict random
Stratified k-fold; CNN, selection, scaler, PCA all fitted inside each
training fold; test on the held-out fold only.
Removes self-hits and selection
leakage.
P3 Strict time-block
Contiguous blocks in recording order as folds, same in-fold fitting.
Removes temporal leakage;
closest to deployment on a new
lap.
2.5 Embedded fit checker (why the paper cares about memory)
The paper's motivation is that robots have little memory and tight timing. The app therefore reports for every model its
stored size, the multiply-accumulate count per decision, and whether it fits a target microcontroller:
 Preset
Flash
RAM
Notes
ATmega32A (8-bit AVR)
32 KB
2 KB
No FPU: use quantised integers; tables in program
memory
FRDM-KL25Z (Cortex-M0+)
128 KB
16 KB
No FPU; integer or soft-float
Generic Cortex-M4F
user input
user input
Hardware float
Worked example the checker must reproduce: the paper's 24-sensor reduced set (952 rows x 7 attributes) is 6664
values: about 26.7 KB as 32-bit floats, about 6.7 KB if quantised to 8 bits, plus 952 label bytes. Cycle estimates are
rough (state this in the UI) and should be replaced by measurements from the C export on real hardware.
3. The model zoo: 28 algorithms in 9 families
Requirement: at least 20 models of different algorithms, not 20 hyperparameter variants of one algorithm. The zoo has
28 so that a few failures (a package missing in the browser) still leave more than 20. 'Native' means the TypeScript
engine; 'sklearn' means scikit-learn in the Pyodide worker. Model Z02 is the champion.
 ID
Algorithm
Family
Engine
Search space (examples)
Z01
KNN (plain)
Instance
Native
k 1-21, metric, weights
Z02
PaperKNN (CNN + attribute selection)
Instance
Native
k, seed, selector, step order
Z03
Edited KNN (Wilson ENN)
Instance
Native
k, editing k
Z04
Nearest centroid
Instance
Native
metric, shrink threshold
Z05
Parzen / probabilistic NN (PNN)
Instance
Native
kernel bandwidth
Z06
Decision tree CART
Tree
Native
criterion, depth, min leaf, ccp alpha
Z07
C4.5-style tree (gain ratio, pruning; J48
analogue)
Tree
Native
min leaf, confidence factor



---
## Page 5

SonarLab - Addendum A
Page 5
ID
Algorithm
Family
Engine
Search space (examples)
Z08
Extra tree (single)
Tree
sklearn
depth, min leaf
Z09
Random forest
Tree ensemble
Native + sklearn
trees, depth, max features
Z10
Extra trees
Tree ensemble
sklearn
trees, depth, max features
Z11
Bagging (decision trees)
Tree ensemble
sklearn
estimators, max samples
Z12
AdaBoost
Boosting
sklearn
estimators, learning rate, base
depth
Z13
Gradient boosting
Boosting
sklearn
estimators, depth, learning rate
Z14
Histogram gradient boosting
Boosting
sklearn
iterations, depth, learning rate
Z15
Gaussian naive Bayes
Probabilistic
Native
variance smoothing
Z16
Linear discriminant analysis
Probabilistic
sklearn
solver, shrinkage
Z17
Quadratic discriminant analysis
Probabilistic
sklearn
regularisation
Z18
Class-conditional Gaussian mixture
Probabilistic
sklearn
components, covariance type
Z19
Logistic regression (multinomial)
Linear
Native + sklearn
C, penalty
Z20
Ridge classifier
Linear
sklearn
alpha
Z21
Linear SVM
Linear
sklearn
C
Z22
SGD classifier (online)
Linear
sklearn
loss, alpha
Z23
Perceptron
Linear
sklearn
alpha, epochs
Z24
SVM with RBF kernel (paper's SMO
analogue)
Kernel
sklearn
C, gamma
Z25
MLP (paper's neural network analogue)
Neural
sklearn
layers, units, alpha
Z26
MLP with temporal window (short-term
memory)
Neural
sklearn
window length m, units
Z27
Soft voting ensemble of the top 3
Meta
sklearn
member choice, weights
Z28
Stacking (tree + KNN + NB, logistic meta)
Meta
sklearn
members, meta C
S01
RIPPER (JRip analogue) - stretch, not
counted
Rules
Native (simple) or
pure-Python
package if
installable
folds, min coverage
 Why these families: the paper compared tree, rule, SVM, neural, Bayes and KNN families; the literature on this
dataset also reports a probabilistic neural network as the most accurate (the abstract of Ozbay Karakus and Er
reports 99.635%), so Z05 is included; Hammad et al. (2019, arXiv 1912.11856) compare ML and deep learning on
the same dataset and are a useful second benchmark (I read only its abstract).
 Z26 is different in kind: it uses the last m sensor readings, so the policy runtime must keep a history buffer per
robot. The original dataset authors studied short-term memory; this tests whether memory helps where sensors are
few.
 Zoo card per model: family, one-line description, training and prediction complexity, interpretability, serialised size,
C-export support (trees, forests, KNN, NB and linear models: yes; RBF SVM: only as support vectors, usually too
large; MLP: weights and activations, yes).
 A zoo registry file (core/ml/zoo.ts) lists id, factory, search space and metadata, so adding a model never touches
the UI.
 Tier 1 (native, runs instantly, no Pyodide): Z01-Z07, Z09, Z15, Z19. Tier 2 (sklearn in Pyodide): the rest.
4. Fair-comparison study protocol
4.1 Rules that make the ranking meaningful
  Same folds for everyone: fold indices are generated once from a seed, stored in the experiment, and reused by
every model and config.



---
## Page 6

SonarLab - Addendum A
Page 6
 Equal tuning budget: each model gets the same number of random-search trials (default 20) per sensor config,
scored by an inner 3-fold CV inside the outer training folds (nested CV). Untuned defaults are reported as a separate
column.
 All preprocessing inside the pipeline: scaler, PCA, CFS, CNN and any imbalance handling are fitted per training
fold.
 Stochastic models: 3 seeds; report mean and standard deviation.
 Imbalance: report macro-F1, balanced accuracy and Matthews correlation beside accuracy, and per-class recall
(Slight-Left is the rare class).
 Sensor configs in the study: 24 raw, 4 (front, left, right, back), 2 (front, left), PCA-4, PCA-2, and the best-4 selected
from the 24 by CFS.
4.2 Staged execution (keeps compute sane)
 Stage
What runs
Rough size
Output
S0 Reproduction
Paper baselines and PaperKNN variants under P1
about 20 fits
Reproduction report
S1 Screening
All 28 models, default parameters, 3 core configs, P2, 5
folds
28 x 3 x 5 = 420 fits
First ranking; drop clear
losers
S2 Tuning
Top 12 models plus Z02 and Z06, all 6 configs, random
search, nested CV, P2 and P3
heavy for slow models
Main results table
S3 Closed loop
Top 8 plus Z02, arenas A1-A3, at least 20 seeds each,
noise sweep
benchmark runner
Driving results
S4 Statistics and
impact
Friedman and post-hoc tests, Pareto front, composite
score
light
Final ranking and figures
Run time depends on the device: the study runner first times a few fits and shows an estimate, supports pause and
resume (progress stored in IndexedDB), and caps parallel Pyodide workers at 2 because each holds hundreds of MB.
Slow models (gradient boosting, RBF SVM at wide grids) are the first candidates to offload (Section 6).
4.3 Statistics
  Friedman test over blocks (config x fold) with Nemenyi post-hoc and a critical-difference diagram; Wilcoxon
signed-rank with Holm correction for 'is anything significantly different from PaperKNN'; McNemar for chosen pairs on
the same test rows; bootstrap confidence intervals on macro-F1.
 Computed with scipy in the Pyodide worker. Because folds are correlated, label these results exploratory in the UI
and the report.
5. Impact analysis: which model actually matters
'Good impact' is made measurable with five axes, each computed per model and per sensor config, then combined with
weights the user can change:
 Axis
Measured as
Default weight
Accuracy impact
Macro-F1 (P3 time-block) and the penalty for reducing 24 -> 4 -> 2 sensors
0.30
Behaviour impact
Closed-loop success rate, collisions, wall-distance error, action-switch jitter
0.30
Efficiency impact
Predict latency p50 and p95, multiply-accumulates per decision
0.15
Footprint impact
Serialised size, flash and RAM estimate, 'fits target MCU' yes or no
0.15
Robustness impact
Slope of macro-F1 and success versus sensor noise and dropout
0.10
 Leaderboard with the champion row pinned and a 'difference from champion' column on every metric; filters by
family, sensor config, protocol and engine.
 Pareto view: macro-F1 against latency against size, highlighting the non-dominated models. The expected, and
interesting, outcome to test is whether PaperKNN sits on the front for small memory.
 Sensor-reduction slope chart: one line per model from 24 to 4 to 2 sensors; steep lines are models that depend on
the full ring.



---
## Page 7

SonarLab - Addendum A
Page 7
 Model-agnostic sensor importance: permutation importance per sensor for each model on a polar plot, plus the
rank correlation between models: do different algorithms agree on which angles matter?
 Per-class view: confusion matrices side by side for any two models, with the rare Slight-Left class highlighted.
 Closed-loop vs open-loop scatter for the whole zoo: the picture that answers whether test accuracy predicts driving
quality.
 Export: leaderboard CSV, all figures as PNG and SVG, and a one-click 'study summary' page for the report.
5.1 Screens added to the main spec
 Screen
Contents
Zoo
28 cards with on/off toggle, search-space editor, engine badge (Native or Python), estimated cost, MCU fit
badge
Reproduction
Paper versus ours table, protocol switch, explanation panel, PaperKNN stage-by-stage sizes
Study runner
Stage selector S0-S4, job table with live status, ETA, pause and resume, failed-job log, export of raw
results
Leaderboard and Impact
Weights sliders, Pareto, slope chart, critical-difference diagram, sensor-importance polar plots
6. Colab and Hugging Face: what is possible
Short answer: yes for part of it, no for a clean 'Vercel app talks to Colab in real time'. For this dataset (5456 rows) most
models train in seconds in the browser, so cloud compute is mostly about scale (big tuning sweeps) and presentation,
not necessity. Do the base work first, as you said. Facts below were checked against current Google and Hugging Face
documentation; verify again before building because both change often.
6.1 Google Colab
  Google has a Colab API for managing runtimes programmatically, but it is documented as beta and available on an
allowlist basis. A public app cannot assume access to it.
 Colab's FAQ says free-tier users commonly see runtime terminations when they bypass the notebook UI (for
example serving a web UI from a Colab runtime); paid plans lift some of these restrictions. Exposing a server from
Colab through a public tunnel is therefore fragile and may be terminated, and sessions are ephemeral.
 Unofficial tools that drive Colab from code exist, and they themselves warn about alpha status and account bans. Do
not build the product on them.
 Recommended Colab use: the app generates a ready-to-run notebook (same data, same fold indices, same seeds,
the zoo code, and a results writer). The user opens it in Colab, runs it, downloads results.json, and imports it into
the leaderboard. No live connection, no terms-of-service risk, and results are reproducible.
6.2 Hugging Face
  Hub as model and results registry (best fit): push trained model bundles (JSON, ONNX, or skops for scikit-learn
models) and the leaderboard CSV to a Hugging Face repo, and pull them back. The user supplies their own token;
keep it in memory only. Use a fine-grained write token limited to one repo. Verify that the official JavaScript Hub client
works in the browser for uploads before committing to it.
 Static Spaces are free for everyone, but Vercel already serves your static app, so a static Space only adds a mirror.
 Compute Spaces (Docker or Gradio) are the place to host a training API, but according to the current Hub
documentation creating them requires a paid plan for personal accounts (free personal accounts can host up to 2
Gradio Spaces on ZeroGPU). CPU Basic is 2 vCPU, 16 GB RAM and 50 GB non-persistent disk, and free hardware
sleeps after 48 hours of inactivity, so expect cold starts.
 Hugging Face also offers a Jobs service for batch scripts on managed hardware; I did not verify its pricing or limits,
so check before relying on it.
6.3 Integration options compared



---
## Page 8

SonarLab - Addendum A
Page 8
Option
How it works
Real time?
Cost and risk
Verdict
A Browser only
Native engine and Pyodide in
workers
Yes
Free, private
Default; finish this first
B Notebook export and
results import
App writes .ipynb; run on Colab,
Kaggle or local Jupyter; import
results.json
No (batch)
Free, ToS-safe
Build first in Phase 9
C Live bridge to a
user-run Colab
Notebook starts a small API and a
tunnel; user pastes the URL into
the app
Near real
time
Fragile; free-tier termination
risk; HTTPS and CORS
needed
Demo only, user's
own account
D Hugging Face
compute Space as
training API
Docker Space runs a FastAPI job
server; app streams progress
Yes
Paid plan needed; cold
starts; ephemeral disk
Optional, after B and
E
E Hugging Face Hub as
registry
Push and pull model bundles and
results
n/a
Free for public repos; token
handling
Build second; good
for the demo
F Serverless compute
elsewhere
Any cloud function or container
service
Yes
Costs; more engineering
Out of scope
6.4 Design now, implement later: the ComputeBackend interface
To keep cloud a plug-in, Phase 2 must already route all training through one interface. The browser is simply the first
backend; results have the same schema wherever they ran.
 interface ComputeBackend {
  id: 'browser' | 'notebook-export' | 'colab-bridge' | 'hf-space';
  capabilities: { maxParallel: number; python: boolean; streaming: boolean; needsAuth: boolean };
  submit(job: TrainJob): JobHandle;               // job = zoo spec + data hash + fold indices + seeds
}
interface JobHandle {
  events(): AsyncIterable<JobEvent>;             // progress, per-fold metrics, logs (SSE or WebSocket remotely)
  result(): Promise<TrainResult>;                // identical schema for every backend
  cancel(): void;
}
Remote protocol if D or C is built: POST /jobs, GET /jobs/{id}/events (Server-Sent Events), GET
/jobs/{id}/result, one job at a time, request size limits, a shared secret supplied by the user, and CORS restricted
to the app's origin.
6.5 Security rules for any cloud feature
  No Hugging Face token, Google credential or secret in the Vercel build, repository or environment variables.
User-supplied tokens stay in memory and are never logged.
 Never run anonymous visitors' pasted code on a server you pay for or own. Remote execution is only against the
user's own notebook or Space.
 Remote endpoints must be HTTPS (the app is served over HTTPS and browsers block mixed content), and every
remote result is validated against the schema before it enters the leaderboard.
 Every imported result carries its backend id, library versions and data hash so a study never silently mixes
incompatible runs.
6.6 Recommended order
  Finish Phases 0-8 plus 2B, 2C and 6B with the browser backend only.
 Phase 9a: notebook export and results import (option B). Phase 9b: Hugging Face Hub push and pull (option E).
 Only if time remains: option C for a live demo, or option D if you take a paid Hugging Face plan.
7. Changes and additions to the main spec
 Topic
Change
Control rate
Default control rate becomes 9 Hz (the dataset was collected at nine samples per second); range stays
2-30 Hz.



---
## Page 9

SonarLab - Addendum A
Page 9
Topic
Change
Champion
PaperKNN (Z02) is pinned as the champion model in Evaluation, Simulator and Benchmark.
Experiment matrix
The '12 core models' become the 28-model zoo; configs gain PCA-4, PCA-2 and CFS-best-4.
Protocols
P1 paper, P2 strict random, P3 strict time-block replace the single 'random CV plus time block' pair.
Dataset facts
Section 3 of the main spec: facts about 5456 rows, three files, four classes and nine samples per second
are now confirmed from the paper; sensor arcs, angle convention and range remain to be verified from
UCI.
Compute
All training goes through the ComputeBackend interface from Phase 2 onward.
Risks added
Zoo run time; Pyodide package availability (drop a model, still above 20); CNN order dependence; paper k
unknown.
7.1 New and changed phases
 Phase
When
Content
2B
After Phase 2
PaperKNN pipeline, CNN, CFS, ablations, three protocols, reproduction report
2C
After 2B
Zoo registry, ComputeBackend interface, Tier 1 native models (Z01-Z07, Z09, Z15, Z19)
4B
With Phase 4
PaperKNN as champion slot in the simulator; history buffer for Z26
6B
After Phase 6
Tier 2 sklearn adapters, study runner S0-S4, statistics, leaderboard, impact analysis, MCU fit
checker
9
After Phase 8
Optional cloud: 9a notebook export and import, 9b Hugging Face Hub, 9c live bridge or
Space
Phase 2B - Paper-faithful model and reproduction
Goal. Implement the paper's final model exactly and reproduce its published numbers, with the strict protocols beside
them.
Deliverables
  cnn.ts (Hart), discretize.ts (Fayyad-Irani MDL), cfs.ts (merit and best-first with backtracking), paperknn.ts
 Protocols P1, P2, P3 in split.ts and cv.ts with in-fold fitting
 Reproduction page (paper versus ours), ablation switches, seed sweep, polar plot of kept sensors
 Unit tests for each stage
Acceptance criteria (agent must demonstrate each before moving on)
  CNN output is a consistent subset: 1-NN on the subset classifies every training row correctly
 Reduction sizes within a factor of 2 of 169, 369, 952 on the paper-protocol files
 CFS keeps about 2 of 4 and 5-9 of 24 attributes and the merit function matches a hand-computed toy example
 Strict protocols give lower or equal accuracy than P1 for reduced KNN, and the page explains the gap
 Leakage test: corrupting held-out rows does not change anything fitted
Prompt to paste into Antigravity
 Read docs/SPEC and docs/ADDENDUM-A. Do Phase 2B only. Implement PaperKNN exactly as Section 2.1 of the addendum:
min-max scaling, Hart's Condensed Nearest Neighbor (CNN means Condensed Nearest Neighbor, not a convolutional
network), then CFS attribute selection (symmetrical uncertainty on MDL-discretised attributes, best-first forward
search with backtracking, stop after 5 non-improving expansions), then KNN. Add the three protocols P1/P2/P3,
the ablations in Section 2.2, a 20-seed sweep, and a Reproduction page comparing against the paper numbers in
Section 1.2 with explanations for mismatches. Post a plan artifact first and wait for approval.
Phase 2C - Model zoo registry and ComputeBackend
Goal. A registry of 28 models, native Tier 1 implementations, and the backend interface so cloud can be added later.
Deliverables
  zoo.ts registry with metadata and search spaces
 Native Z01-Z07, Z09, Z15, Z19



---
## Page 10

SonarLab - Addendum A
Page 10
 ComputeBackend interface with BrowserBackend as the only implementation
 Zoo page
Acceptance criteria (agent must demonstrate each before moving on)
  Each Tier 1 model trains and evaluates from the UI under P2
 All training goes through ComputeBackend (a test fails if a page calls a model directly)
 Adding a dummy model to the registry makes it appear in the UI with no UI code change
Prompt to paste into Antigravity
 Do Phase 2C of docs/ADDENDUM-A. Create core/ml/zoo.ts (28 entries per Section 3, Tier 2 entries marked pending),
implement the native Tier 1 models, and introduce the ComputeBackend/JobHandle interfaces from Section 6.4 with a
BrowserBackend. Route every training call through it. Build the Zoo page with cards and search-space editors.
Phase 6B - Study runner, statistics and impact analysis
Goal. Turn the zoo into a study: run stages S0-S4 and produce the ranking and figures.
Deliverables
  Tier 2 sklearn adapters via the Pyodide worker
 Study runner with stages, ETA, pause and resume, failed-job log
 Friedman, Nemenyi, Wilcoxon-Holm, McNemar, bootstrap CIs
 Leaderboard, Pareto, slope chart, sensor-importance polar plots, composite score with weight sliders, MCU fit
checker
Acceptance criteria (agent must demonstrate each before moving on)
  At least 20 distinct algorithms complete S1 under P2 on 3 configs; failures are listed, not hidden
 S2 and S3 run for the top models and stored results reload after a browser restart
 Critical-difference diagram and Pareto front render from stored results
 Changing a weight slider reorders the leaderboard instantly
 CSV and figure export work
Prompt to paste into Antigravity
 Do Phase 6B of docs/ADDENDUM-A. Add Tier 2 sklearn adapters through the existing Pyodide worker, the study runner
(stages S0-S4, nested CV with equal tuning budget, same stored folds for all models, pause/resume in IndexedDB),
scipy-based statistics, and the Leaderboard and Impact screens from Section 5, including the MCU fit checker.
Report any model that cannot run in the browser instead of silently skipping it.
Phase 9 - Optional cloud compute (after the base work is finished)
Goal. Add notebook export and import, then Hugging Face Hub registry, then optionally a live backend.
Deliverables
  9a: generate an .ipynb with data, folds, seeds, zoo code and a results writer; import results.json with schema and
version checks
 9b: push and pull model bundles and the leaderboard to the user's Hugging Face repo with an in-memory token
 9c (optional): ColabBridge or HfSpace implementation of ComputeBackend with SSE progress
Acceptance criteria (agent must demonstrate each before moving on)
  A notebook run in Colab reproduces a browser-run result for one model within sampling noise
 Imported results show backend id, library versions and data hash
 No secrets anywhere in the repository or Vercel settings
Prompt to paste into Antigravity
 Do Phase 9a first, then stop and wait for me. Generate a self-contained .ipynb from the current study config
(data from the public data URL, stored fold indices, seeds, zoo code, results.json writer) and an import flow with
schema validation. Do not add any live connection to Colab. Do not store credentials anywhere.
8. Report deliverables and master prompt addendum



---
## Page 11

SonarLab - Addendum A
Page 11
8.1 What the finished study must show
  Reproduction table (paper versus ours) and an honest explanation of every gap, including the paper-protocol versus
strict-protocol difference for PaperKNN.
 Main results table: 28 models x 6 sensor configs, macro-F1 and accuracy under P2 and P3, with confidence intervals.
 Critical-difference diagram, Pareto front (macro-F1, latency, size), sensor-reduction slope chart.
 Closed-loop table for the top models and PaperKNN, and the open-loop versus closed-loop scatter.
 MCU fit table, including the paper's 24-sensor reduced set and its quantised size.
 A clear answer to: is the paper's compact KNN a good final model once speed, memory and driving behaviour are
counted, and which sensors does every model agree on?
8.2 Master prompt addendum (send once, before Phase 2B)
 Docs/ADDENDUM-A extends docs/SPEC and wins on any conflict. New rules: (1) PaperKNN (Condensed Nearest Neighbor
set reduction, then CFS attribute selection, then KNN) is the champion model and must be implemented exactly as
specified; CNN never means convolutional network; (2) every model is evaluated under protocols P1, P2, P3 and
nothing fitted outside the training fold in P2 and P3; (3) all training goes through the ComputeBackend interface;
(4) no secrets in the repository or Vercel settings, and no server-side execution of pasted code; (5) when a fact
about the paper, WEKA, Hugging Face or Colab matters, verify it from the official source and tell me what you
could not verify. Work phase by phase in the order 2B, 2C, 4B, 6B, then 9 only when I say so.
Items to verify yourself: the 2018 conference version of the paper versus the 2019 extended version used here; the value of k and the fold
count used by the authors; which sensors the paper's attribute selection kept; current Colab and Hugging Face terms, pricing and limits.

