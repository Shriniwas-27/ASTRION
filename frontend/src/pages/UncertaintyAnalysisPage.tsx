import React from 'react';
import {
  Activity,
  Gauge,
  GitBranch,
  Scale,
} from 'lucide-react';
import {
  KeyValueRow,
  ResearchCard,
  ScientificNotice,
  SectionHeader,
  StatusBadge,
} from '../components/ui/ResearchCard';
import { REFERENCE_DATASET_AUDIT } from '../data/researchMetadata';
import { ActiveModelResponse, ClassificationResponse, DatasetProvenance } from '../types/astrion';

interface UncertaintyAnalysisPageProps {
  provenance: DatasetProvenance;
  classificationResult: ClassificationResponse | null;
  activeModel: ActiveModelResponse | null;
}

export const UncertaintyAnalysisPage: React.FC<UncertaintyAnalysisPageProps> = ({
  provenance,
  classificationResult,
  activeModel,
}) => {
  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge label="LIVE PER-ASTEROID SUMMARY" tone="amber" />
            <StatusBadge label="Historical cohort metrics unavailable" tone="slate" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Probability Calibration &amp; Uncertainty Analysis
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Live uncertainty summaries are shown only for the most recent backend classification; cohort calibration metrics remain a separate research evaluation.
          </p>
        </div>
      </div>

      <ResearchCard>
        <SectionHeader title="Latest live classification summary" subtitle="Per-asteroid response from the E_no_diameter_xgb_bootstrap12 API. Not an evaluation cohort." badge={<StatusBadge label={classificationResult ? 'LIVE RESULT' : 'NO SELECTION'} tone={classificationResult ? 'emerald' : 'slate'} />} />
        {classificationResult ? <>
          <KeyValueRow label="Asteroid" value={`${classificationResult.name ?? 'Name unavailable'} · ${classificationResult.asteroid_id}`} mono />
          <KeyValueRow label="Predicted class" value={classificationResult.predicted_class} />
          <KeyValueRow label="Stored dataset label" value={classificationResult.dataset_label === null ? 'Not available' : classificationResult.dataset_label === 1 ? 'Hazardous (1)' : 'Non-Hazardous (0)'} />
          <KeyValueRow label="Calibrated dataset-label probability" value={`${(classificationResult.calibrated_probability * 100).toFixed(2)}%`} mono />
          <KeyValueRow label="Classification threshold" value={`${(classificationResult.classification_threshold * 100).toFixed(1)}% · ${classificationResult.threshold_policy}`} />
          <KeyValueRow label="Predictive entropy" value={`${classificationResult.predictive_entropy_nats.toFixed(5)} nats`} />
          <KeyValueRow label="Ensemble disagreement standard deviation" value={classificationResult.ensemble_disagreement_std.toFixed(6)} mono />
          <KeyValueRow label="Model" value={`${classificationResult.model_id} · ${classificationResult.ensemble_members} members`} mono />
          <ScientificNotice variant="warning">Predictive entropy summarizes uncertainty in the binary calibrated dataset-label distribution; it is not a physical uncertainty measurement. Ensemble disagreement standard deviation describes score spread/model instability across members; it is not a calibrated confidence interval or a complete uncertainty decomposition. The calibrated value is not actual impact or collision probability.</ScientificNotice>
        </> : <p role="status" className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-400">No backend classification result is selected. Run a classification from Hazard Classification to see per-asteroid entropy and ensemble spread.</p>}
      </ResearchCard>

      <ResearchCard>
        <SectionHeader title="Serving calibration metadata" subtitle="Active API model metadata, separate from cohort-level historical calibration evaluation." />
        <KeyValueRow label="Serving model" value={activeModel?.model_id ?? 'Metadata unavailable'} mono />
        <KeyValueRow label="Calibration method" value={activeModel?.calibration ?? 'Metadata unavailable'} />
        <KeyValueRow label="Live probability target" value="Dataset-defined hazardous/PHA label; not actual impact probability" />
      </ResearchCard>

      <ScientificNotice variant="warning" title="Research cohort metrics unavailable">
        The historical reliability, probability-distribution and Brier-score panels below contain no evaluation results. A live per-asteroid response does not supply or replace cohort evaluation metrics.
      </ScientificNotice>

      {/* Historical Reliability Diagram + Probability Distribution */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard className="flex flex-col justify-between">
          <SectionHeader
            title="Historical research reliability diagram"
            subtitle="Positive class: Hazardous (dataset-defined label). Equal-frequency binning recommended for class-imbalanced data."
            badge={<StatusBadge label="Awaiting Predictions" tone="slate" />}
          />

          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#060b19]/90 px-4 py-12 text-center">
            <Activity className="h-8 w-8 text-violet-400/70" />
            <p className="mt-2.5 text-xs font-semibold text-slate-200">
              Reliability diagram — awaiting calibrated predictions
            </p>
            <p className="mt-1 max-w-sm text-[11px] text-slate-400">
              Will plot mean predicted probability vs. observed hazardous-class frequency per bin,
              perfect calibration reference line, bin boundaries, sample counts, and confidence
              intervals.
            </p>
          </div>
        </ResearchCard>

        <ResearchCard className="flex flex-col justify-between">
          <SectionHeader
            title="Historical research probability distribution"
            subtitle="Histogram of predicted hazardous-class probabilities across the evaluation cohort."
            badge={<StatusBadge label="Awaiting Predictions" tone="slate" />}
          />

          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#060b19]/90 px-4 py-12 text-center">
            <Gauge className="h-8 w-8 text-cyan-400/70" />
            <p className="mt-2.5 text-xs font-semibold text-slate-200">
              Probability distribution — awaiting model predictions
            </p>
            <p className="mt-1 max-w-sm text-[11px] text-slate-400">
              Will display predictions per bin, total evaluated observations, positive-class
              prevalence, and evaluation dataset/split.
            </p>
          </div>
        </ResearchCard>
      </div>

      {/* Brier Score + Predictive Entropy + Ensemble Disagreement */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ResearchCard>
          <SectionHeader
            title="Brier Score"
            subtitle="Lower values indicate better probabilistic accuracy against a prevalence-based reference predictor."
            badge={<Scale className="h-4 w-4 text-cyan-400" />}
          />
          <div className="mb-3 rounded-lg border border-slate-800 bg-[#050814] p-3 text-center font-mono-tabular text-xs text-cyan-200">
            BS = (1 / N) · Σ (pᵢ − yᵢ)²
          </div>
          <KeyValueRow label="Model Brier score" value="Not available" muted />
          <KeyValueRow label="Reference predictor Brier score" value="Not available" muted />
          <KeyValueRow
            label="Positive-class prevalence (reference CSV)"
            value={`~${REFERENCE_DATASET_AUDIT.hazardousPrevalencePercent}%`}
            mono
          />
          <KeyValueRow label="Evaluation cohort" value="Not available" muted />
          <KeyValueRow label="Number of observations (N)" value="Not available" muted />
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Predictive Entropy"
            subtitle="Quantifies prediction ambiguity in nats (maximum ≈ 0.693 nats at p = 0.5)."
          />
          <div className="mb-3 rounded-lg border border-slate-800 bg-[#050814] p-3 text-center font-mono-tabular text-xs text-violet-200">
            H(p) = −p log(p) − (1 − p) log(1 − p)
          </div>
          <KeyValueRow label="Mean predictive entropy" value="Not available" muted />
          <KeyValueRow label="Maximum binary entropy" value="≈ 0.693 nats (at p = 0.5)" mono />
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Predictive entropy measures output ambiguity for a single probability estimate and does
            not independently separate aleatoric and epistemic uncertainty. Entropy alone is not a
            complete uncertainty estimate.
          </p>
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Ensemble Disagreement"
            subtitle="Historical cohort-level ensemble spread analysis; the live result above is a per-asteroid member-score spread summary."
            badge={<StatusBadge label="COHORT METRIC UNAVAILABLE" tone="slate" />}
          />
          <KeyValueRow label="Ensemble disagreement score" value="Not available" muted />
          <KeyValueRow label="Active ensemble members" value="Not available" muted />
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Predictive entropy measures ambiguity in the binary calibrated dataset-label distribution. Ensemble disagreement standard deviation reflects score spread across members; it is not a confidence interval, a complete uncertainty decomposition, or a physical uncertainty measurement.
          </p>
        </ResearchCard>
      </div>

      {/* Calibration Methodology & Comparison */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Leakage-Safe Calibration Methodology"
            subtitle="Historical research protocol and cohort comparisons; not a description of live per-asteroid response evaluation."
            badge={<GitBranch className="h-4 w-4 text-violet-400" />}
          />
          <KeyValueRow label="Historical cohort fitted calibration result" value="Unavailable from the active-model endpoint" muted />
          <KeyValueRow label="Candidate methods" value="Platt scaling · Isotonic regression" />

          <ol className="mt-3 space-y-1.5 text-xs text-slate-300">
            <li>1. Train base classifier solely on the training partition.</li>
            <li>2. Generate uncalibrated scores on a separate asteroid-grouped calibration/validation partition.</li>
            <li>3. Fit Platt scaling or Isotonic regression strictly on that calibration partition.</li>
            <li>4. Evaluate calibrated probabilities on an untouched asteroid-grouped test partition (or fold-isolated CV).</li>
          </ol>
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Calibration Comparison"
            subtitle="Comparison populated only after uncalibrated and calibrated test evaluations finish."
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                  <th className="py-2 pr-3">Variant</th>
                  <th className="py-2 pr-3">Brier Score</th>
                  <th className="py-2 pr-3">Log Loss</th>
                  <th className="py-2">Calib. Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {['Uncalibrated model', 'Platt-scaled model', 'Isotonic-calibrated model'].map(
                  (variant) => (
                    <tr key={variant}>
                      <td className="py-2.5 pr-3 font-medium text-slate-200">{variant}</td>
                      <td className="font-mono-tabular py-2.5 pr-3 text-slate-500">Not available</td>
                      <td className="font-mono-tabular py-2.5 pr-3 text-slate-500">Not available</td>
                      <td className="font-mono-tabular py-2.5 text-slate-500">Not available</td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </ResearchCard>
      </div>

      {/* Experiment Metadata & Disclaimer */}
      <ResearchCard>
        <SectionHeader
          title="Calibration Experiment Metadata"
          subtitle="Provenance fields required for reproducible uncertainty claims."
        />
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <KeyValueRow label="Model name &amp; version" value="Unavailable" muted />
            <KeyValueRow label="Feature configuration (A–E)" value="Unavailable" muted />
            <KeyValueRow label="Positive-class definition" value="Hazardous (dataset label)" />
            <KeyValueRow label="Historical calibration method / cohort result" value="Unavailable" muted />
            <KeyValueRow label="Calibration dataset / split" value="Unavailable" muted />
          </div>
          <div>
            <KeyValueRow label="Test dataset / split" value="Unavailable" muted />
            <KeyValueRow label="Evaluated observations / unique IDs" value="Unavailable" muted />
            <KeyValueRow
              label="Dataset revision / SHA-256"
              value={provenance.sha256 ?? 'Unavailable (awaiting raw CSV bytes)'}
              mono={Boolean(provenance.sha256)}
              muted={!provenance.sha256}
            />
            <KeyValueRow label="Calibration timestamp" value="Unavailable" muted />
          </div>
        </div>

        <div className="mt-4">
          <ScientificNotice variant="warning" title="Scientific Disclaimer">
            Calibrated probabilities describe the model&apos;s estimated probability of the
            dataset-defined hazardous class. They are <strong>not</strong> asteroid impact
            probabilities or collision probabilities, and calibration does not establish physical
            correctness or causal relationships.
          </ScientificNotice>
        </div>
      </ResearchCard>
    </div>
  );
};
