'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge, Panel, PanelHeader } from '@/components/primitives';

interface DifferenceItem {
  topic: string;
  basePaper: string;
  ourApproach: string;
  impact: string;
}

const DIFFERENCES: readonly DifferenceItem[] = [
  {
    topic: '1. Algorithms & Model Diversity',
    basePaper:
      'Evaluated 5 WEKA classifiers (J48, SMO, JRipper, MLP, Naive Bayes) and focused only on improving KNN.',
    ourApproach:
      'Compares 9 distinct techniques trained in Colab: Linear Regression, Multiple Regression, Logistic Regression, Maximum Likelihood Estimation (MLE), Principal Component Analysis (PCA), Random Forest, Decision Trees, KNN, and Naive Bayes alongside the Base Paper model.',
    impact:
      'Shows clearly where linear, probabilistic, ensemble, and subspace methods succeed or break down on curved robot trajectories.',
  },
  {
    topic: '2. Closed-Loop Autonomous Simulation (3 Paths)',
    basePaper:
      'Evaluated strictly offline on static recorded CSV files in WEKA — zero simulated or live wall-following robot testing after model training.',
    ourApproach:
      'Executes every Colab-trained model directly inside a deterministic 60 Hz physics / 9 Hz decision simulator across 3 progressive paths: Easy (open loop), Medium (angled turns + center block), and Hard (obstacle slalom).',
    impact:
      'Proves whether a high offline CSV accuracy actually finishes 2 laps without collisions under sensor noise and corner transitions.',
  },
  {
    topic: '3. Class Imbalance & Rare Left-Turn Focus',
    basePaper:
      'Reported overall classification accuracy only, where Move-Forward (2,205 rows) and Sharp-Right-Turn (2,097 rows) dominate Slight-Left-Turn (only 328 rows).',
    ourApproach:
      'Tracks Macro-F1, Balanced Accuracy, per-class F1, and 4 x 4 confusion counts so weak performance on rare Slight-Left-Turn recovery is immediately exposed.',
    impact:
      'Prevents models with misleadingly high accuracy from crashing when navigating reflex walls or inner corners.',
  },
  {
    topic: '4. Feature Compression vs Dimensionality Reduction',
    basePaper:
      'Used WEKA CFS greedy attribute selection (removing sensors) plus Hart CNN row filtering.',
    ourApproach:
      'Evaluates both supervised feature selection (Base Paper CFS) and unsupervised orthogonal projection (PCA), plus linear/MLE continuous representations.',
    impact:
      'Tests whether preserving variance across all 24 ultrasonic angles outperforms hard-dropping 17 sensors.',
  },
  {
    topic: '5. Reproducible Colab-to-Browser Deployment',
    basePaper: 'Required desktop Java + WEKA GUI manually on each split file.',
    ourApproach:
      'Trains cleanly in Google Colab, exports compact JSON weights/trees/prototypes with standardized metrics, and runs real-time inference locally in any browser with zero backend server.',
    impact:
      'Enables instant sharing, repeatability, and side-by-side multi-path testing from a single static link.',
  },
];

export function DifferencesTabClient() {
  return (
    <div className="flex flex-col gap-3">
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="text-[16px] font-medium tracking-[-0.01em] text-[var(--text)]">
                3. What We Did Differently
              </h1>
              <Badge variant="default">OURS VS MADI &amp; BABA-ALI (2019)</Badge>
            </div>
            <p className="text-[12px] text-[var(--text-dim)]">
              Key differences between our 9-technique Colab pipeline + 3-path autonomous simulator
              and the original Base Paper methodology.
            </p>
          </div>
          <Link
            href="/comparison"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--text)] bg-[var(--surface-2)] px-3 text-[12px] font-medium text-[var(--text)]"
          >
            Go to Full Comparison
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </Panel>

      <div className="flex flex-col gap-3">
        {DIFFERENCES.map((item) => (
          <Panel key={item.topic}>
            <PanelHeader title={item.topic} />
            <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-3">
              <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-mute)]">
                  Base Paper Approach
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-dim)]">
                  {item.basePaper}
                </p>
              </div>
              <div className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-2)] p-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--ok)]">
                  What We Did Differently
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text)]">
                  {item.ourApproach}
                </p>
              </div>
              <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]">
                  Why It Matters
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-dim)]">
                  {item.impact}
                </p>
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
