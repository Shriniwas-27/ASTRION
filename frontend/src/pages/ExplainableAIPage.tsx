import React from 'react';
import { AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';
import { KeyValueRow, ResearchCard, ScientificNotice, SectionHeader, StatusBadge } from '../components/ui/ResearchCard';
import { ILLUSTRATIVE_SHAP_GLOBAL, ILLUSTRATIVE_SHAP_LOCAL } from '../data/researchMetadata';
import { BackendAsteroidDetailsResponse, BackendConnectionStatus, PageId, SelectedRecordState, ShapResponse } from '../types/astrion';

interface ExplainableAIPageProps {
  selection: SelectedRecordState;
  backendStatus: BackendConnectionStatus;
  backendAsteroidId: number | null;
  backendDetails: BackendAsteroidDetailsResponse | null;
  backendRecordId: number | null;
  shapResult: ShapResponse | null;
  shapLoading: boolean;
  shapError: string | null;
  onSelectBackendRecord: (recordId: number | null) => void;
  onRequestShap: () => void;
  onNavigate: (page: PageId) => void;
}

const FEATURE_UNITS: Record<string, string> = {
  relative_velocity: 'km/h',
  miss_distance: 'km',
  inclination: 'degrees',
  semi_major_axis: 'AU',
  perihelion_distance: 'AU',
  orbital_period: 'days',
};

function labelForDatasetValue(value: number | null): string {
  if (value === 1) return 'Hazardous (stored dataset label)';
  if (value === 0) return 'Non-Hazardous (stored dataset label)';
  return 'Unavailable';
}

export const ExplainableAIPage: React.FC<ExplainableAIPageProps> = ({
  selection,
  backendStatus,
  backendAsteroidId,
  backendDetails,
  backendRecordId,
  shapResult,
  shapLoading,
  shapError,
  onSelectBackendRecord,
  onRequestShap,
  onNavigate,
}) => {
  const maxGlobal = Math.max(...ILLUSTRATIVE_SHAP_GLOBAL.map((item) => item.meanAbsShap));
  const maxIllustrativeLocal = Math.max(...ILLUSTRATIVE_SHAP_LOCAL.map((item) => Math.abs(item.contribution)));
  const isSelectedDetails = backendAsteroidId !== null && backendDetails?.asteroid_id === backendAsteroidId;
  const selectedObservations = isSelectedDetails ? backendDetails.observations : [];
  const maxContribution = shapResult ? Math.max(...shapResult.contributions.map((item) => Math.abs(item.shap_value)), 1e-12) : 1;

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge label="Backend TreeSHAP" tone="amber" />
            <StatusBadge label="E_no_diameter · member 00" tone="violet" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Explainable AI (SHAP)</h1>
          <p className="mt-1 max-w-3xl text-xs text-slate-400">Request a local explanation for an explicitly selected backend catalogue asteroid and one of its returned SQLite observation records.</p>
        </div>
      </div>

      <ScientificNotice variant="warning" title="Required interpretation limitation">
        This explanation describes bootstrap ensemble member 00 on the raw margin/log-odds scale. It does not explain the calibrated 12-member ensemble probability and does not establish physical causality.
      </ScientificNotice>

      {backendStatus === 'unavailable' && (
        <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-950/20 p-3 text-xs text-amber-100">
          Backend unavailable. SHAP requests require the local API; retry after its connection is restored.
        </div>
      )}

      <ResearchCard>
        <SectionHeader
          title="Live backend explanation"
          subtitle="The selector contains backend SQLite record_id values returned for the selected asteroid; CSV sourceRowIndex values are not valid here."
          badge={<StatusBadge label={backendAsteroidId === null ? 'Selection required' : isSelectedDetails ? 'Backend catalogue' : 'Loading catalogue details'} tone={backendAsteroidId === null ? 'slate' : 'emerald'} />}
        />

        {backendAsteroidId === null ? (
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/35 p-4 text-xs text-slate-300">
            <p className="font-semibold text-white">Select a backend catalogue asteroid first.</p>
            <p className="mt-1 text-slate-400">A locally selected CSV asteroid{selection.selectedObservation ? ` (CSV row ${selection.selectedObservation.sourceRowIndex})` : ''} cannot identify a SQLite observation record for SHAP.</p>
            <button type="button" onClick={() => onNavigate('search')} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200">Open Asteroid Search <ArrowRight className="h-3 w-3" /></button>
          </div>
        ) : !isSelectedDetails ? (
          <p role="status" className="rounded-lg border border-dashed border-slate-700 bg-slate-900/35 p-4 text-xs text-slate-400">Backend details for asteroid {backendAsteroidId} are unavailable. Look it up again in Asteroid Search.</p>
        ) : selectedObservations.length === 0 ? (
          <p role="status" className="rounded-lg border border-dashed border-slate-700 bg-slate-900/35 p-4 text-xs text-slate-400">No backend SQLite observation records are available for asteroid {backendAsteroidId}; a SHAP request cannot be made.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <label className="block text-xs text-slate-300" htmlFor="shap-record-id">
              Backend SQLite observation record
              <select id="shap-record-id" aria-label="Backend SQLite observation record" value={backendRecordId ?? ''} onChange={(event) => onSelectBackendRecord(event.target.value === '' ? null : Number(event.target.value))} className="mt-1.5 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none">
                <option value="">Choose an observation record…</option>
                {selectedObservations.map((observation) => (
                  <option key={observation.record_id} value={observation.record_id}>
                    record_id {observation.record_id} · velocity {observation.relative_velocity === null ? 'not available' : `${observation.relative_velocity.toLocaleString()} km/h`} · miss distance {observation.miss_distance === null ? 'not available' : `${observation.miss_distance.toLocaleString()} km`} · label {observation.hazardous_label === null ? 'unavailable' : observation.hazardous_label}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-[10px] text-slate-500">These are SQLite record_id values, not local CSV sourceRowIndex values.</span>
            </label>
            <button type="button" onClick={onRequestShap} disabled={backendRecordId === null || shapLoading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-45">
              <Sparkles className="h-4 w-4" />{shapLoading ? 'Computing SHAP…' : 'Request SHAP explanation'}
            </button>
          </div>
        )}

        {backendAsteroidId !== null && selectedObservations.length > 0 && backendRecordId === null && (
          <p role="status" className="mt-3 text-xs text-slate-400">Observations are available. Choose a SQLite record above to enable SHAP.</p>
        )}
        {shapLoading && <p role="status" className="mt-4 rounded-lg border border-cyan-500/30 bg-cyan-950/15 p-3 text-xs text-cyan-100">Requesting TreeSHAP explanation from the backend…</p>}
        {shapError && <p role="alert" className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-200">SHAP request failed: {shapError}</p>}
      </ResearchCard>

      {shapResult && (
        <ResearchCard>
          <SectionHeader title="Backend SHAP explanation" subtitle="Values below are returned by the API for this selected catalogue record." badge={<StatusBadge label="API result · member 00" tone="emerald" />} />
          <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            <KeyValueRow label="Asteroid ID" value={String(shapResult.asteroid_id)} mono />
            <KeyValueRow label="Asteroid name" value={shapResult.name ?? 'Name unavailable'} />
            <KeyValueRow label="SQLite record_id" value={String(backendRecordId)} mono />
            <KeyValueRow label="Stored dataset label" value={labelForDatasetValue(shapResult.dataset_label)} />
            <KeyValueRow label="Model ID" value={shapResult.model_id} mono />
            <KeyValueRow label="Feature configuration" value={shapResult.feature_configuration} />
            <KeyValueRow label="Explainer method" value={shapResult.explainer_method} />
            <KeyValueRow label="Output scale" value={shapResult.output_scale} />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-500">Base value</p><p className="mt-1 font-mono-tabular text-sm text-white">{shapResult.base_value.toFixed(8)}</p></div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-500">Final raw margin</p><p className="mt-1 font-mono-tabular text-sm text-white">{shapResult.final_output_raw_margin.toFixed(8)}</p></div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-500">SHAP additivity absolute error</p><p className="mt-1 font-mono-tabular text-sm text-white">{shapResult.shap_additivity_abs_error.toExponential(4)}</p></div>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">Contribution count: <strong className="font-mono-tabular text-slate-200">{shapResult.contributions.length}</strong></p>

          <div className="mt-5">
            <SectionHeader title="Ordered feature contributions" subtitle="The zero line is centered. Amber bars increase member 00's raw margin; cyan bars decrease it. Values and API order are preserved." />
            {shapResult.contributions.length === 0 ? (
              <p className="rounded border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-400">The API returned no feature contributions.</p>
            ) : (
              <div className="space-y-3">
                {shapResult.contributions.map((item, index) => {
                  const positive = item.shap_value >= 0;
                  const width = Math.max(Math.abs(item.shap_value) / maxContribution * 100, Math.abs(item.shap_value) > 0 ? 0.5 : 0);
                  const unit = FEATURE_UNITS[item.feature];
                  return (
                    <div key={`${item.feature}-${index}`} className="rounded-lg border border-slate-800/80 bg-slate-900/35 p-3" data-testid="shap-contribution">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <strong className="break-all text-slate-100">{item.feature}</strong>
                        <span className="font-mono-tabular text-slate-400">Feature value: {item.feature_value.toLocaleString(undefined, { maximumFractionDigits: 8 })}{unit ? ` ${unit}` : ''}</span>
                      </div>
                      <div className="mt-2 grid grid-cols-[1fr_2px_1fr] items-center gap-1" aria-label={`${item.feature} SHAP contribution`}>
                        <div className="flex h-3 justify-end overflow-hidden rounded-l bg-slate-950"><div className={positive ? '' : 'rounded-l bg-gradient-to-l from-cyan-400 to-cyan-700'} style={{ width: positive ? '0%' : `${width}%` }} /></div>
                        <div className="h-5 bg-slate-500" />
                        <div className="flex h-3 justify-start overflow-hidden rounded-r bg-slate-950"><div className={positive ? 'rounded-r bg-gradient-to-r from-amber-400 to-orange-600' : ''} style={{ width: positive ? `${width}%` : '0%' }} /></div>
                      </div>
                      <div className="mt-1 flex justify-between gap-2 text-[11px]">
                        <span className="text-slate-500">decreases</span>
                        <span className={`font-mono-tabular font-semibold ${positive ? 'text-amber-300' : 'text-cyan-300'}`}>{positive ? '+' : ''}{item.shap_value.toFixed(8)} · {item.direction}</span>
                        <span className="text-slate-500">increases</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">{shapResult.interpretation_caution}</p>
        </ResearchCard>
      )}

      <ResearchCard>
        <SectionHeader title="Research illustration — global feature importance" subtitle="Historical illustrative mean absolute SHAP values. These are not returned by the live API and are not evaluation metrics." badge={<StatusBadge label="RESEARCH ILLUSTRATION · NOT LIVE API" tone="amber" />} />
        <div className="space-y-3">
          {ILLUSTRATIVE_SHAP_GLOBAL.map((item) => {
            const widthPct = item.meanAbsShap / maxGlobal * 100;
            return <div key={item.feature} className="space-y-1"><div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="font-medium text-slate-200">{item.feature}</span><span className="font-mono-tabular text-[11px] text-cyan-300">Mean |SHAP value|: {item.meanAbsShap.toFixed(2)} (illustration)</span></div><div className="h-3 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800"><div className="animate-bar-grow h-full rounded-full bg-gradient-to-r from-cyan-500/80 to-violet-500/80" style={{ width: `${widthPct}%` }} /></div><p className="text-[10px] text-slate-500">{item.note}</p></div>;
          })}
        </div>
      </ResearchCard>

      <ResearchCard>
        <SectionHeader title="Research illustration — individual contribution layout" subtitle="Sample preview only; kept separate from API-generated member 00 results." badge={<StatusBadge label="ILLUSTRATIVE SAMPLE · NOT LIVE API" tone="amber" />} />
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-[11px]"><span className="text-slate-400">Baseline: <strong className="text-slate-200">Unavailable (illustration)</strong></span><span className="text-slate-400">Final output: <strong className="text-slate-200">Unavailable (illustration)</strong></span><span className="text-slate-400">Scale: <strong className="text-slate-200">Sample only</strong></span></div>
        <div className="space-y-3">{ILLUSTRATIVE_SHAP_LOCAL.map((item) => { const positive = item.direction === 'increases'; const widthPct = Math.abs(item.contribution) / maxIllustrativeLocal * 100; return <div key={item.feature} className="space-y-1"><div className="flex items-center justify-between text-xs"><span className="text-slate-200">{item.feature}</span><span className={`font-mono-tabular text-[11px] ${positive ? 'text-amber-300' : 'text-cyan-300'}`}>{positive ? '+' : ''}{item.contribution.toFixed(2)} ({positive ? 'increases' : 'decreases'})</span></div><div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900"><div className={`h-full rounded-full ${positive ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-gradient-to-r from-cyan-500 to-blue-500'}`} style={{ width: `${widthPct}%` }} /></div></div>; })}</div>
      </ResearchCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader title="Scientific interpretation" subtitle="Model attribution describes output allocation, not physical causality." badge={<Sparkles className="h-4 w-4 text-cyan-400" />} />
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300"><li><strong className="text-white">Attribution vs. causation:</strong> SHAP values describe how one trained model allocates output score across input features; they do not identify causal physical laws.</li><li><strong className="text-white">Not an impact probability:</strong> Contributions describe model output, not physical Earth-impact risk.</li><li><strong className="text-white">Dataset label:</strong> Any stored hazardous label is displayed as a separate dataset field and is not a SHAP output.</li></ul>
        </ResearchCard>
        <ResearchCard>
          <SectionHeader title="Research provenance safeguards" subtitle="Historical research illustrations remain distinct from the live serving model." badge={<AlertTriangle className="h-4 w-4 text-amber-400" />} />
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300"><li><strong className="text-amber-200">Serving configuration:</strong> Live API explanations use E_no_diameter and member 00 only.</li><li><strong className="text-white">Research illustrations:</strong> Legacy charts are marked as illustrations and are not substituted for a live response.</li><li><strong className="text-white">No calibrated ensemble SHAP:</strong> The live result is a single-member raw-margin explanation.</li></ul>
        </ResearchCard>
      </div>
    </div>
  );
};
