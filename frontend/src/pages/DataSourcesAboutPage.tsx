import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cpu,
  Database,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  KeyValueRow,
  ResearchCard,
  SectionHeader,
  StatusBadge,
} from '../components/ui/ResearchCard';
import {
  PROJECT_GUIDE,
  REFERENCE_DATASET_AUDIT,
  TEAM_MEMBERS,
} from '../data/researchMetadata';
import { DatasetProvenance } from '../types/astrion';

interface DataSourcesAboutPageProps {
  provenance: DatasetProvenance;
}

export const DataSourcesAboutPage: React.FC<DataSourcesAboutPageProps> = ({
  provenance,
}) => {
  const isCsvLoaded = provenance.importStatus === 'loaded';

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge label="Available" tone="emerald" />
            <StatusBadge label="In progress" tone="cyan" />
            <StatusBadge label="Planned" tone="amber" />
            <StatusBadge label="Not integrated" tone="slate" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Data Sources &amp; Research Documentation
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Project transparency, research methodology, leakage safeguards, limitations, and team
            contributors.
          </p>
        </div>
      </div>

      {/* Research Objective */}
      <ResearchCard>
        <SectionHeader
          title="Research Objective"
          badge={<BookOpen className="h-4 w-4 text-cyan-400" />}
        />
        <p className="text-sm leading-relaxed text-slate-200">
          ASTRION investigates whether physics-informed, leakage-aware and explainable machine
          learning can classify dataset-defined Near-Earth Object hazard labels while generalizing
          to previously unseen asteroid identities and independently sourced data.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {[
            'Interpretable baseline and gradient-boosted classifiers',
            'Physics-informed feature engineering',
            'Identity leakage prevention (asteroid-ID-grouped splits)',
            'Target-definition leakage investigation',
            'Definition-inclusive versus leakage-controlled feature comparison',
            'SHAP explainability for global and local attribution',
            'Probability calibration and uncertainty analysis',
            'External validation using independently sourced data',
          ].map((obj) => (
            <div
              key={obj}
              className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-900/45 px-3 py-2 text-xs text-slate-300"
            >
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
              <span>{obj}</span>
            </div>
          ))}
        </div>
      </ResearchCard>

      {/* Data Sources (4 cards) */}
      <div>
        <h2 className="mb-3 text-xs font-semibold tracking-wider text-slate-300 uppercase">
          Data Sources &amp; Integration Status
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <ResearchCard>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-white">
                <Database className="h-4 w-4 text-emerald-400" />
                Original project CSV
              </span>
              <StatusBadge label="Available" tone="emerald" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Initial dataset (`neo (3).csv`) and original target labels (90,836 observations across
              27,423 unique asteroid IDs).
            </p>
          </ResearchCard>

          <ResearchCard>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-white">
                <Database className="h-4 w-4 text-slate-400" />
                NASA/JPL Small-Body Database (SBDB)
              </span>
              <StatusBadge label="Not integrated" tone="slate" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Planned source for verified orbital elements, solution epochs, and physical
              parameters.
            </p>
          </ResearchCard>

          <ResearchCard>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-white">
                <Database className="h-4 w-4 text-slate-400" />
                NASA/JPL Close Approach Data (CAD)
              </span>
              <StatusBadge label="Not integrated" tone="slate" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Planned source for close-approach events, nominal miss distances, and relative
              encounter velocities.
            </p>
          </ResearchCard>

          <ResearchCard>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-white">
                <Database className="h-4 w-4 text-slate-400" />
                ESA NEOCC
              </span>
              <StatusBadge label="Not integrated" tone="slate" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Planned external catalog for cross-source validation. Supervised external evaluation
              is strictly distinguished from distributional analysis when compatible target labels
              are unavailable.
            </p>
          </ResearchCard>
        </div>
      </div>

      {/* Dataset Provenance Summary + ML Methodology */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Original Dataset Provenance Summary"
            subtitle="Verified counts from the original project dataset audit."
          />
          <KeyValueRow label="File" value={REFERENCE_DATASET_AUDIT.fileName} mono />
          <KeyValueRow
            label="Observations"
            value={REFERENCE_DATASET_AUDIT.totalObservations.toLocaleString('en-US')}
            mono
          />
          <KeyValueRow
            label="Unique asteroid identities"
            value={REFERENCE_DATASET_AUDIT.uniqueAsteroidIds.toLocaleString('en-US')}
            mono
          />
          <KeyValueRow
            label="Hazardous-labelled observations"
            value={REFERENCE_DATASET_AUDIT.hazardousObservations.toLocaleString('en-US')}
            mono
          />
          <KeyValueRow
            label="Non-hazardous-labelled observations"
            value={REFERENCE_DATASET_AUDIT.nonHazardousObservations.toLocaleString('en-US')}
            mono
          />
          <KeyValueRow
            label="Verified SHA-256 (from raw CSV bytes)"
            value={
              isCsvLoaded && provenance.sha256 ? (
                <span className="break-all text-[11px] text-emerald-300">
                  {provenance.sha256}
                </span>
              ) : (
                'Unavailable until neo (3).csv is loaded'
              )
            }
            mono={Boolean(isCsvLoaded && provenance.sha256)}
            muted={!isCsvLoaded || !provenance.sha256}
          />
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Machine Learning Methodology"
            subtitle="Planned modeling, tuning, and probabilistic evaluation pipeline."
            badge={<Cpu className="h-4 w-4 text-violet-400" />}
          />
          <div className="space-y-2.5 text-xs leading-relaxed text-slate-300">
            <p>
              <strong className="text-white">Models (Planned):</strong> Logistic Regression, Random
              Forest, XGBoost, and LightGBM.
            </p>
            <p>
              <strong className="text-white">Training protocol:</strong> Class-imbalance handling,
              hyperparameter tuning, asteroid-ID-grouped evaluation, and training-fold-only
              preprocessing.
            </p>
            <p>
              <strong className="text-white">Classification metrics:</strong> PR-AUC,
              hazardous-class precision and recall, recall at a predefined precision target,
              ROC-AUC, F1-score, balanced accuracy, and accuracy.
            </p>
            <p>
              <strong className="text-white">Probability quality:</strong> Brier score, log loss,
              reliability diagrams, and leakage-safe calibration assessment.
            </p>
          </div>
        </ResearchCard>
      </div>

      {/* Leakage-Aware Evaluation + Limitations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Leakage-Aware Evaluation"
            badge={<ShieldCheck className="h-4 w-4 text-cyan-400" />}
          />
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div>
              <p className="font-semibold text-white">Identity leakage</p>
              <p className="mt-0.5 text-slate-400">
                Repeated observations of the same asteroid ID must never appear in both training and
                test partitions.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white">Target-definition leakage</p>
              <p className="mt-0.5 text-slate-400">
                Absolute magnitude (H) and MOID may encode information directly related to the rules
                used to construct the hazardous label. ASTRION compares definition-inclusive and
                leakage-controlled feature configurations, with preprocessing fitted strictly within
                training folds.
              </p>
            </div>
          </div>
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Research Limitations"
            badge={<AlertTriangle className="h-4 w-4 text-amber-400" />}
          />
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
            <li>• The original CSV does not provide complete orbital elements or reference epochs.</li>
            <li>• External data coverage and label compatibility may vary across catalogs.</li>
            <li>• Group-aware evaluation tests generalization to unseen asteroid identities, not actual future collision risk.</li>
            <li>• SHAP explains model behaviour, not physical causation.</li>
            <li>• Calibration does not guarantee reliability under distribution shift.</li>
            <li>• Dataset-defined hazard classifications are not impact probabilities.</li>
          </ul>
        </ResearchCard>
      </div>

      {/* Team Section */}
      <ResearchCard>
        <SectionHeader
          title="ASTRION Project Team"
          subtitle="Academic machine-learning research team and project guidance."
          badge={<Users className="h-4 w-4 text-cyan-400" />}
        />

        <div className="grid gap-4 md:grid-cols-3">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
            >
              <p className="text-sm font-semibold text-white">{member.name}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{member.role}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-500/20 bg-cyan-950/15 px-4 py-3 text-xs">
          <span className="text-slate-300">
            <strong className="text-cyan-200">{PROJECT_GUIDE.role}:</strong> {PROJECT_GUIDE.name}
          </span>
          <span className="text-[11px] text-slate-400">
            All unexecuted experiments and external integrations remain transparently marked as
            planned / not integrated.
          </span>
        </div>
      </ResearchCard>
    </div>
  );
};
