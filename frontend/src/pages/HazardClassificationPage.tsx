import React from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { KeyValueRow, ResearchCard, ScientificNotice, SectionHeader, StatusBadge } from '../components/ui/ResearchCard';
import { SERVED_MODEL_ID } from '../services/backendApi';
import { ClassificationResponse, PageId, SelectedRecordState } from '../types/astrion';

interface HazardClassificationPageProps {
  selection: SelectedRecordState;
  backendAsteroidId: number | null;
  backendDetails: { asteroid_id: number; name: string | null } | null;
  backendOrbitError: string | null;
  classificationResult: ClassificationResponse | null;
  classificationLoading: boolean;
  classificationError: string | null;
  onClassify: () => void;
  onNavigate: (page: PageId) => void;
}

export const HazardClassificationPage: React.FC<HazardClassificationPageProps> = ({
  selection,
  backendAsteroidId,
  backendDetails,
  backendOrbitError,
  classificationResult,
  classificationLoading,
  classificationError,
  onClassify,
  onNavigate,
}) => {
  const datasetLabel = classificationResult?.dataset_label === null || classificationResult?.dataset_label === undefined
    ? 'Unavailable'
    : classificationResult.dataset_label === 1 ? 'Hazardous (1)' : 'Non-Hazardous (0)';

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge label="Live serving model" tone="amber" />
            <StatusBadge label={SERVED_MODEL_ID} tone="violet" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Hazard Classification</h1>
          <p className="mt-1 max-w-2xl text-xs text-slate-400">The backend constructs the frozen feature rows from its SQLite catalogue and serves only the diameter-excluded 12-member model. Manual form values and local CSV selections are not inference inputs.</p>
        </div>
        <button type="button" onClick={() => onNavigate('search')} className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25">Choose backend asteroid <ArrowRight className="h-3.5 w-3.5" /></button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <ResearchCard>
          <SectionHeader title="Backend Catalogue Selection" subtitle="Classification requires an asteroid selected through Backend Catalogue Lookup on Asteroid Search." badge={<StatusBadge label={backendAsteroidId === null ? 'No backend asteroid selected' : 'Backend catalogue'} tone={backendAsteroidId === null ? 'slate' : 'emerald'} />} />
          {backendAsteroidId === null ? (
            <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/35 p-4 text-xs text-slate-400">
              <p>No backend catalogue asteroid selected. A locally selected CSV asteroid is kept separate and cannot be used for live inference.</p>
              {selection.selectedAsteroid && <p className="mt-2 text-[11px] text-amber-200">Local CSV selection: {selection.selectedAsteroid.name} · CSV row {selection.selectedObservation?.sourceRowIndex ?? '—'} (not backend-selected).</p>}
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/15 p-3">
              <p className="font-mono-tabular text-xs text-cyan-200">Asteroid ID {backendAsteroidId}</p>
              <p className="mt-1 text-sm font-semibold text-white">{backendDetails?.name ?? 'Name unavailable'}</p>
              <p className="mt-1 text-[11px] text-slate-400">Source: integration backend SQLite catalogue</p>
              {backendOrbitError && <p role="status" className="mt-2 text-xs text-amber-200">Orbital data unavailable: {backendOrbitError}. Classification will report missing required features without substituting another model.</p>}
            </div>
          )}
          <div className="mt-4 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-[11px] text-slate-400">
            <p className="font-semibold text-slate-200">Request contract</p>
            <code className="mt-1 block font-mono-tabular text-cyan-200">{`{ "asteroid_id": ${backendAsteroidId ?? '<selected ID>'}, "model_id": "${SERVED_MODEL_ID}" }`}</code>
            <p className="mt-2">No diameters, local CSV row numbers, or manually entered feature values are sent.</p>
          </div>
          <button type="button" onClick={onClassify} disabled={backendAsteroidId === null || classificationLoading} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/50 bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-45">
            <ShieldAlert className="h-4 w-4" />{classificationLoading ? 'Classifying…' : 'Run E_no_diameter ensemble classification'}
          </button>
          {classificationError && <p role="alert" className="mt-3 rounded-lg border border-rose-500/40 bg-rose-950/20 px-3 py-2 text-xs text-rose-200">{classificationError}</p>}
        </ResearchCard>

        <ResearchCard>
          <SectionHeader title="Classification Result" subtitle="Prediction and stored dataset label are separate quantities; the calibrated score concerns the supplied dataset label only." badge={<StatusBadge label={classificationLoading ? 'Loading' : classificationResult ? 'Completed' : classificationError ? 'Unavailable' : 'Awaiting request'} tone={classificationResult ? 'emerald' : classificationError ? 'amber' : 'slate'} />} />
          {!classificationResult ? (
            <p role="status" className="mb-3 rounded-lg border border-dashed border-slate-700 bg-slate-900/35 p-3 text-xs text-slate-400">{classificationLoading ? 'The backend is constructing features and evaluating all 12 ensemble members…' : classificationError ?? 'No classification result yet.'}</p>
          ) : (
            <>
              <div className={`mb-3 rounded-lg border p-3 ${classificationResult.dataset_label !== null && ((classificationResult.dataset_label === 1) !== (classificationResult.predicted_class === 'Hazardous')) ? 'border-amber-500/40 bg-amber-950/15' : 'border-slate-700 bg-slate-900/40'}`}>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Prediction</p><p className="mt-1 text-lg font-bold text-white">{classificationResult.predicted_class}</p>
                <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-400">Stored dataset label</p><p className="mt-1 text-sm font-semibold text-slate-200">{datasetLabel}</p>
                {classificationResult.dataset_label !== null && ((classificationResult.dataset_label === 1) !== (classificationResult.predicted_class === 'Hazardous')) && <p className="mt-2 text-xs text-amber-200">Prediction and stored label disagree for this asteroid.</p>}
              </div>
              <KeyValueRow label="Asteroid" value={`${classificationResult.name ?? 'Name unavailable'} · ${classificationResult.asteroid_id}`} />
              <KeyValueRow label="Raw ensemble score" value={classificationResult.raw_score.toFixed(6)} mono />
              <KeyValueRow label="Calibrated dataset-label probability" value={`${(classificationResult.calibrated_probability * 100).toFixed(2)}%`} mono />
              <KeyValueRow label="Classification threshold" value={classificationResult.classification_threshold.toFixed(2)} mono />
              <KeyValueRow label="Threshold policy" value={classificationResult.threshold_policy} />
              <KeyValueRow label="Model name · version" value={`${classificationResult.model_name} · ${classificationResult.model_version}`} />
              <KeyValueRow label="Model ID · feature configuration" value={`${classificationResult.model_id} · ${classificationResult.feature_configuration}`} />
              <KeyValueRow label="Ensemble members" value={String(classificationResult.ensemble_members)} mono />
              <KeyValueRow label="Predictive entropy" value={`${classificationResult.predictive_entropy_nats.toFixed(4)} nats`} mono />
              <KeyValueRow label="Ensemble disagreement (SD)" value={classificationResult.ensemble_disagreement_std.toFixed(4)} mono />
              <KeyValueRow label="Computation time" value={`${classificationResult.computation_ms.toFixed(2)} ms`} mono />
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">{classificationResult.disclaimer}</p>
            </>
          )}
          <div className="mt-4"><ScientificNotice variant="warning" title="Scientific interpretation">The calibrated value estimates the dataset-defined hazardous/PHA label. It is not actual impact probability. Entropy and ensemble disagreement are uncertainty summaries, not confidence intervals.</ScientificNotice></div>
        </ResearchCard>
      </div>
    </div>
  );
};
