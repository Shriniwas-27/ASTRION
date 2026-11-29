import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  KeyValueRow,
  ResearchCard,
  ScientificNotice,
  SectionHeader,
  StatusBadge,
} from '../components/ui/ResearchCard';
import {
  ILLUSTRATIVE_SHAP_GLOBAL,
  ILLUSTRATIVE_SHAP_LOCAL,
} from '../data/researchMetadata';
import { PageId, SelectedRecordState } from '../types/astrion';

interface ExplainableAIPageProps {
  selection: SelectedRecordState;
  onNavigate: (page: PageId) => void;
}

export const ExplainableAIPage: React.FC<ExplainableAIPageProps> = ({
  selection,
  onNavigate,
}) => {
  const ast = selection.selectedAsteroid;
  const obs = selection.selectedObservation;
  const maxGlobal = Math.max(...ILLUSTRATIVE_SHAP_GLOBAL.map((d) => d.meanAbsShap));
  const maxLocal = Math.max(...ILLUSTRATIVE_SHAP_LOCAL.map((d) => Math.abs(d.contribution)));

  // Live local SHAP requires all 5 conditions:
  // 1. Selected asteroid identity, 2. Selected source observation,
  // 3. Actual prediction record, 4. Trained model, 5. Computed SHAP explanation.
  const hasSelectedAsteroid = Boolean(ast);
  const hasSelectedObservation = Boolean(obs);
  const hasActualPrediction = false;
  const hasTrainedModel = false;
  const hasComputedShap = false;
  const canShowLiveLocalShap =
    hasSelectedAsteroid &&
    hasSelectedObservation &&
    hasActualPrediction &&
    hasTrainedModel &&
    hasComputedShap;

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge label="ILLUSTRATIVE SHAP VALUES" tone="amber" />
            <StatusBadge label="Awaiting Trained Models" tone="slate" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Explainable AI (SHAP)
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Global and local feature attribution architecture for transparent NEO hazard
            classification.
          </p>
        </div>
      </div>

      {/* Prominent Illustrative Warning */}
      <ScientificNotice variant="warning" title="Illustrative Sample Visualization Notice">
        All charts on this page use illustrative sample data. Actual SHAP outputs will appear only
        after trained models are connected and explanations are computed. Sample visualizations must
        not be interpreted as experimental research results.
      </ScientificNotice>

      {/* Feature Configuration Consistency + Model Metadata */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Feature Configuration Consistency"
            subtitle="Separating illustrative sample plots from live model configuration."
          />
          <KeyValueRow
            label="Illustrative chart feature configuration"
            value="Definition-inclusive illustration (sample preview only)"
          />
          <KeyValueRow
            label="Actual selected prediction configuration"
            value="Unavailable — no prediction computed"
            muted
          />
          <KeyValueRow
            label="Actual model configuration"
            value="Unavailable — no trained model connected"
            muted
          />
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            ASTRION never mixes a definition-inclusive illustration with a leakage-controlled
            prediction as if they originated from the same model.
          </p>
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Model &amp; SHAP Metadata"
            subtitle="Populated automatically once trained models and Tree/Linear SHAP explainers run."
          />
          <KeyValueRow label="Model name &amp; version" value="Unavailable" muted />
          <KeyValueRow label="Feature configuration (A–E)" value="Unavailable" muted />
          <KeyValueRow label="Target class" value="Hazardous (dataset-defined label)" />
          <KeyValueRow
            label="Evaluation dataset / split"
            value="Unavailable (Training / Validation / Group-held-out test / External ESA)"
            muted
          />
          <KeyValueRow label="SHAP explainer method" value="Unavailable" muted />
          <KeyValueRow label="SHAP output scale" value="Unavailable (e.g., log-odds or probability)" muted />
          <KeyValueRow label="Background / reference dataset" value="Unavailable" muted />
          <KeyValueRow label="Observations used for global SHAP" value="Unavailable" muted />
        </ResearchCard>
      </div>

      {/* Global Feature Importance (Illustrative) */}
      <ResearchCard>
        <SectionHeader
          title="Global Feature Importance"
          subtitle="Mean |SHAP value| — summarizes the average absolute contribution of each feature across the specified evaluation observations. It does not indicate whether a feature increases or decreases the prediction."
          badge={<StatusBadge label="ILLUSTRATIVE SHAP VALUES · Definition-inclusive" tone="amber" />}
        />

        <div className="space-y-3">
          {ILLUSTRATIVE_SHAP_GLOBAL.map((item) => {
            const widthPct = (item.meanAbsShap / maxGlobal) * 100;
            return (
              <div key={item.feature} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-200">{item.feature}</span>
                  <span className="font-mono-tabular text-[11px] text-cyan-300">
                    Mean |SHAP value|: {item.meanAbsShap.toFixed(2)} (sample)
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                  <div
                    className="animate-bar-grow h-full rounded-full bg-gradient-to-r from-cyan-500/80 to-violet-500/80"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-500">{item.note}</p>
              </div>
            );
          })}
        </div>

        <p className="mt-4 rounded-lg border border-slate-800 bg-slate-900/50 p-3 font-mono-tabular text-[11px] text-slate-400">
          Computation rule when connected: mean(abs(SHAP values), axis=0) over documented
          evaluation cohort observations.
        </p>
      </ResearchCard>

      {/* Local SHAP: Live Selected Observation Gate + Illustrative Local Preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Selected Asteroid Local Explanation"
            subtitle="Requires asteroid identity, source observation, prediction record, trained model, and computed SHAP output."
          />

          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/45 p-3.5 text-xs">
            <KeyValueRow
              label="1. Selected asteroid identity"
              value={ast ? `${ast.name} (ID ${ast.id})` : 'Not selected'}
              muted={!ast}
            />
            <KeyValueRow
              label="2. Selected source observation"
              value={obs ? `CSV Row #${obs.sourceRowIndex}` : 'Not selected'}
              mono={Boolean(obs)}
              muted={!obs}
            />
            <KeyValueRow label="3. Actual prediction record" value="Unavailable" muted />
            <KeyValueRow label="4. Trained model" value="Unavailable (not connected)" muted />
            <KeyValueRow label="5. Computed SHAP explanation" value="Unavailable" muted />
          </div>

          {!canShowLiveLocalShap && (
            <div className="mt-4 rounded-lg border border-dashed border-slate-700 bg-slate-900/35 p-4 text-xs text-slate-400">
              <p className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                Live local SHAP explanation unavailable
              </p>
              <p className="mt-1 leading-relaxed">
                ASTRION will never generate synthetic local SHAP values for an unselected
                observation or an untrained model. Once the Python backend computes an actual
                prediction and SHAP values, feature name, actual feature value, contribution
                magnitude, direction, baseline output, final output, and explainer output scale will
                appear here.
              </p>
              {!ast && (
                <button
                  type="button"
                  onClick={() => onNavigate('search')}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Select an asteroid in Asteroid Search
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Individual Prediction — Feature Contributions"
            subtitle="Illustrative layout preview showing positive (increases score) and negative (decreases score) contributions."
            badge={<StatusBadge label="ILLUSTRATIVE SAMPLE" tone="amber" />}
          />

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-[11px]">
            <span className="text-slate-400">
              Baseline output: <strong className="text-slate-200">Unavailable (sample)</strong>
            </span>
            <span className="text-slate-400">
              Final output: <strong className="text-slate-200">Unavailable (sample)</strong>
            </span>
            <span className="text-slate-400">
              Scale: <strong className="text-slate-200">Explainer-dependent</strong>
            </span>
          </div>

          <div className="space-y-3">
            {ILLUSTRATIVE_SHAP_LOCAL.map((item) => {
              const isPos = item.direction === 'increases';
              const widthPct = (Math.abs(item.contribution) / maxLocal) * 100;
              return (
                <div key={item.feature} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200">{item.feature}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        isPos ? 'text-amber-300' : 'text-cyan-300'
                      }`}
                    >
                      {isPos ? `+${item.contribution.toFixed(2)}` : item.contribution.toFixed(2)} (
                      {isPos ? 'increases' : 'decreases'})
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className={`h-full rounded-full ${
                        isPos
                          ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                          : 'bg-gradient-to-r from-cyan-500 to-blue-500'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ResearchCard>
      </div>

      {/* Scientific Interpretation & Leakage Awareness */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Scientific Interpretation"
            subtitle="Understanding model attribution versus physical causality."
            badge={<Sparkles className="h-4 w-4 text-cyan-400" />}
          />
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
            <li>
              <strong className="text-white">Absolute magnitude (H):</strong> A lower absolute
              magnitude generally corresponds to a brighter object and may be associated with a
              larger estimated diameter, depending on albedo.
            </li>
            <li>
              <strong className="text-white">Attribution vs. causation:</strong> SHAP values
              describe how a specific trained model allocates output score across input features—not
              causal physical laws.
            </li>
            <li>
              <strong className="text-white">Not an impact probability:</strong> Positive SHAP
              contributions push the score toward the dataset-defined hazardous label, not physical
              Earth-impact risk.
            </li>
          </ul>
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Leakage &amp; Group-Aware Cohort Safeguards"
            subtitle="Ensuring explanations reflect genuine generalization rather than target encoding."
            badge={<AlertTriangle className="h-4 w-4 text-amber-400" />}
          />
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
            <li>
              <strong className="text-amber-200">H and MOID leakage warning:</strong>{' '}
              Definition-inclusive explanations often highlight H and MOID because those quantities
              are directly linked to the target-label definition—never interpret them as independent
              physical evidence of hazard.
            </li>
            <li>
              <strong className="text-white">Feature-set provenance:</strong> Real explanations will
              tag whether the model used Baseline (A), Orbital (B), Definition-inclusive (C),
              Leakage-controlled (D), or Physics-informed (E) features.
            </li>
            <li>
              <strong className="text-white">Group-aware cohorts:</strong> Global SHAP summaries
              will explicitly identify Training, Validation, Asteroid-level group-held-out test, or
              External ESA evaluation cohorts without mixing cohorts.
            </li>
          </ul>
        </ResearchCard>
      </div>
    </div>
  );
};
