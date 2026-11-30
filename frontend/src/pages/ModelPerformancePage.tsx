import React, { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  GitMerge,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import {
  KeyValueRow,
  ResearchCard,
  ScientificNotice,
  SectionHeader,
  StatusBadge,
} from '../components/ui/ResearchCard';
import {
  FEATURE_CONFIGURATIONS,
  PLANNED_MODELS,
  REFERENCE_DATASET_AUDIT,
} from '../data/researchMetadata';
import {
  DatasetProvenance,
  ExperimentStatus,
  FeatureConfigKey,
} from '../types/astrion';

interface ModelPerformancePageProps {
  provenance: DatasetProvenance;
}

const STATUS_BADGES: Record<ExperimentStatus, { label: string; tone: 'slate' | 'cyan' | 'emerald' | 'rose' }> = {
  planned: { label: 'Planned experiment', tone: 'slate' },
  running: { label: 'Experiment running', tone: 'cyan' },
  completed: { label: 'Completed experiment', tone: 'emerald' },
  failed: { label: 'Failed experiment', tone: 'rose' },
};

/** Describes whether a configuration contains H and/or MOID, from its feature list. */
function describeHMoid(cfg: { includedFeatures: string[] }) {
  const hasH = cfg.includedFeatures.some((f) => f.includes('absolute_magnitude'));
  const hasMoid = cfg.includedFeatures.some((f) => f.includes('MOID'));
  if (hasH && hasMoid) {
    return { short: 'Includes H & MOID', badge: 'Definition-inclusive (contains H/MOID)', includesAny: true };
  }
  if (hasMoid) {
    return { short: 'Includes MOID · excludes H', badge: 'Contains MOID (H excluded)', includesAny: true };
  }
  return { short: 'Excludes H & MOID', badge: 'Leakage-safe against H/MOID', includesAny: false };
}

export const ModelPerformancePage: React.FC<ModelPerformancePageProps> = ({
  provenance,
}) => {
  const [selectedConfig, setSelectedConfig] = useState<FeatureConfigKey>('D');
  const activeConfigSpec =
    FEATURE_CONFIGURATIONS.find((c) => c.key === selectedConfig) ??
    FEATURE_CONFIGURATIONS[3];

  const currentExperimentStatus: ExperimentStatus = 'planned';
  const statusMeta = STATUS_BADGES[currentExperimentStatus];

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge label="EVALUATION PENDING · NO FABRICATED METRICS" tone="amber" />
            <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Model Performance &amp; Leakage-Aware Evaluation
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Reproducible evaluation dashboard across feature configurations A–E using
            asteroid-ID-grouped splits and imbalanced-class metrics.
          </p>
        </div>
      </div>

      <ScientificNotice variant="warning" title="Research Transparency Notice">
        No models have been trained or evaluated in this frontend yet. All metric cells, confusion
        matrix entries, ROC curves, precision–recall curves, and false-negative analyses display
        honest awaiting/unavailable states until verified Python backend experiment artifacts are
        saved.
      </ScientificNotice>

      {/* Feature Configurations A-E Selector & Comparison */}
      <ResearchCard>
        <SectionHeader
          title="Feature Configurations A–E"
          subtitle="Compare all five canonical feature sets under identical asteroid-grouped evaluation splits."
          badge={<Layers className="h-4 w-4 text-cyan-400" />}
        />

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {FEATURE_CONFIGURATIONS.map((cfg) => {
            const isActive = cfg.key === selectedConfig;
            return (
              <button
                key={cfg.key}
                type="button"
                onClick={() => setSelectedConfig(cfg.key)}
                className={`rounded-xl border p-3 text-left transition ${
                  isActive
                    ? 'border-cyan-500/60 bg-cyan-950/30'
                    : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-white">{cfg.name}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-400">
                  {describeHMoid(cfg).short}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-cyan-200">{activeConfigSpec.name}</h3>
            <StatusBadge
              label={describeHMoid(activeConfigSpec).badge}
              tone={describeHMoid(activeConfigSpec).includesAny ? 'violet' : 'cyan'}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-300">{activeConfigSpec.description}</p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase">
                Included features
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-200">
                {activeConfigSpec.includedFeatures.map((f) => (
                  <li key={f} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-cyan-400" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase">
                Excluded features
              </p>
              {activeConfigSpec.excludedFeatures.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-xs text-slate-400">
                  {activeConfigSpec.excludedFeatures.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-amber-300/90">
                  None excluded — includes H and MOID for definition benchmark only.
                </p>
              )}
            </div>
          </div>
        </div>
      </ResearchCard>

      {/* Model Comparison Table */}
      <ResearchCard>
        <SectionHeader
          title={`Model Comparison — ${activeConfigSpec.name}`}
          subtitle="Original dataset has ~9.73% hazardous-labelled observations; accuracy alone must not guide model selection."
          badge={<StatusBadge label="Not Evaluated" tone="slate" />}
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                <th className="py-2.5 pr-4">Model</th>
                <th className="py-2.5 pr-3">Precision</th>
                <th className="py-2.5 pr-3">Recall</th>
                <th className="py-2.5 pr-3">F1-score</th>
                <th className="py-2.5 pr-3">ROC-AUC</th>
                <th className="py-2.5 pr-3">PR-AUC</th>
                <th className="py-2.5 pr-3">Accuracy</th>
                <th className="py-2.5 pr-3">Balanced Acc.</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {PLANNED_MODELS.map((model) => (
                <tr key={model.id} className="hover:bg-slate-900/40">
                  <td className="py-3 pr-4 font-semibold text-slate-100">{model.name}</td>
                  <td className="font-mono-tabular py-3 pr-3 text-slate-500">Not evaluated</td>
                  <td className="font-mono-tabular py-3 pr-3 text-slate-500">Not evaluated</td>
                  <td className="font-mono-tabular py-3 pr-3 text-slate-500">Not evaluated</td>
                  <td className="font-mono-tabular py-3 pr-3 text-slate-500">Not evaluated</td>
                  <td className="font-mono-tabular py-3 pr-3 text-slate-500">Not evaluated</td>
                  <td className="font-mono-tabular py-3 pr-3 text-slate-500">Not evaluated</td>
                  <td className="font-mono-tabular py-3 pr-3 text-slate-500">Not evaluated</td>
                  <td className="py-3 text-right">
                    <StatusBadge label="Planned" tone="slate" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ResearchCard>

      {/* Confusion Matrix + ROC / PR Curves */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ResearchCard>
          <SectionHeader
            title="Confusion Matrix"
            subtitle="Evaluation cohort & classification threshold: Not evaluated."
          />
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <p className="text-[10px] text-slate-400 uppercase">True Negative (TN)</p>
              <p className="font-mono-tabular mt-1 text-sm font-semibold text-slate-500">
                Unavailable
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <p className="text-[10px] text-slate-400 uppercase">False Positive (FP)</p>
              <p className="font-mono-tabular mt-1 text-sm font-semibold text-slate-500">
                Unavailable
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <p className="text-[10px] text-slate-400 uppercase">False Negative (FN)</p>
              <p className="font-mono-tabular mt-1 text-sm font-semibold text-slate-500">
                Unavailable
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <p className="text-[10px] text-slate-400 uppercase">True Positive (TP)</p>
              <p className="font-mono-tabular mt-1 text-sm font-semibold text-slate-500">
                Unavailable
              </p>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Populated only from untouched asteroid-grouped test predictions.
          </p>
        </ResearchCard>

        <ResearchCard className="flex flex-col justify-between">
          <SectionHeader
            title="ROC Curve"
            subtitle="True Positive Rate vs. False Positive Rate from held-out scores."
          />
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-900/40 px-4 py-10 text-center">
            <BarChart3 className="h-7 w-7 text-slate-600" />
            <p className="mt-2 text-xs font-semibold text-slate-300">
              ROC curve — awaiting evaluation
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              ROC-AUC: Not evaluated
            </p>
          </div>
        </ResearchCard>

        <ResearchCard className="flex flex-col justify-between">
          <SectionHeader
            title="Precision–Recall Curve"
            subtitle={`PR baseline equals hazardous prevalence of evaluation cohort (~${REFERENCE_DATASET_AUDIT.hazardousPrevalencePercent}% in full CSV).`}
          />
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-900/40 px-4 py-10 text-center">
            <BarChart3 className="h-7 w-7 text-slate-600" />
            <p className="mt-2 text-xs font-semibold text-slate-300">
              Precision–recall curve — awaiting evaluation
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              PR-AUC: Not evaluated
            </p>
          </div>
        </ResearchCard>
      </div>

      {/* Group-Aware Split Verification + False-Negative Analysis */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Group-Aware Split Verification"
            subtitle="Repeated observations of the same asteroid ID must never span training and test partitions."
            badge={<GitMerge className="h-4 w-4 text-cyan-400" />}
          />
          <KeyValueRow label="Grouping key" value="Original asteroid ID (`id`)" />
          <KeyValueRow label="Split strategy" value="StratifiedGroupKFold (planned)" />
          <KeyValueRow label="Training observations" value="Not evaluated" muted />
          <KeyValueRow label="Validation observations" value="Not evaluated" muted />
          <KeyValueRow label="Test observations" value="Not evaluated" muted />
          <KeyValueRow label="Unique asteroid IDs per split" value="Not evaluated" muted />
          <KeyValueRow
            label="Overlapping asteroid IDs between splits"
            value="Not verified (0 required for valid split)"
            muted
          />
          <KeyValueRow label="Group split verification status" value="Pending split audit" muted />
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="False-Negative Analysis"
            subtitle="Inspecting missed hazardous-labelled observations once held-out evaluation completes."
            badge={<ShieldAlert className="h-4 w-4 text-amber-400" />}
          />
          <KeyValueRow label="False-negative count" value="Not available" muted />
          <KeyValueRow label="False-negative rate" value="Not available" muted />
          <KeyValueRow label="Hazardous-class recall" value="Not available" muted />
          <KeyValueRow label="Missed asteroid IDs &amp; original rows" value="Not available" muted />
          <KeyValueRow
            label="Breakdown by diameter / velocity / orbital regime"
            value="Not available"
            muted
          />
          <KeyValueRow
            label="Associated model &amp; feature configuration"
            value={activeConfigSpec.name}
          />
        </ResearchCard>
      </div>

      {/* Experiment Metadata & Lifecycle States */}
      <ResearchCard>
        <SectionHeader
          title="Experiment Metadata &amp; Lifecycle"
          subtitle="Audit trail required to mark any experiment as completed."
          badge={<Clock className="h-4 w-4 text-violet-400" />}
        />
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <KeyValueRow
              label="Dataset SHA-256"
              value={provenance.sha256 ?? 'Unavailable (awaiting raw CSV bytes)'}
              mono={Boolean(provenance.sha256)}
              muted={!provenance.sha256}
            />
            <KeyValueRow label="Dataset revision" value={provenance.fileName ?? 'neo.csv'} mono />
            <KeyValueRow label="Split strategy" value="StratifiedGroupKFold (planned)" />
            <KeyValueRow label="Grouping key" value="id (Original asteroid ID)" mono />
            <KeyValueRow label="Selected feature configuration" value={activeConfigSpec.name} />
            <KeyValueRow label="Model name &amp; version" value="Unavailable" muted />
          </div>
          <div>
            <KeyValueRow label="Hyperparameter configuration" value="Unavailable" muted />
            <KeyValueRow label="Random seed" value="Unavailable" muted />
            <KeyValueRow label="Classification threshold" value="Unavailable" muted />
            <KeyValueRow label="Calibration method" value="Unavailable" muted />
            <KeyValueRow label="Evaluation timestamp" value="Unavailable" muted />
            <KeyValueRow label="Model artifact version" value="Unavailable" muted />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
          <span>Experiment lifecycle states:</span>
          <StatusBadge label="Planned experiment" tone="slate" />
          <StatusBadge label="Experiment running" tone="cyan" />
          <StatusBadge label="Completed experiment" tone="emerald" />
          <StatusBadge label="Failed experiment" tone="rose" />
        </div>
      </ResearchCard>
    </div>
  );
};
