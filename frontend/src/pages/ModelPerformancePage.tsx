import React, { useEffect, useMemo, useState } from 'react';
import { ActiveModelResponse } from '../types/astrion';
import { getMatchedCohortEvaluation } from '../services/backendApi';
import { KeyValueRow, ResearchCard, ScientificNotice, SectionHeader, StatusBadge } from '../components/ui/ResearchCard';

type Curve = { fpr?: number[]; tpr?: number[]; precision?: number[]; recall?: number[] };
type Evaluation = {
  config: string; model: string; modelName: string; observations: number; asteroids: number;
  rocAuc: number; averagePrecision: number; precision?: number; recall?: number; f1?: number;
  accuracy?: number; balancedAccuracy?: number; threshold?: number; thresholdSource?: string;
  confusion?: { tn: number; fp: number; fn: number; tp: number }; falseNegativeCount?: number; falseNegativeRate?: number;
  roc: Curve; pr: Curve; sourceFile: string; sourceSha256: string;
};
type Payload = {
  source: string; cohort: { designation: string; observations: number; asteroids: number; trainingAsteroids: number; processedSha256: string };
  disclosure: string; unavailable: Record<string, string>; results: Evaluation[]; ablations: Evaluation[];
  calibration: { variants: { variant: string; asteroids: number; rocAuc: number; averagePrecision: number; brierScore: number; logLoss: number; ece: number }[]; method: string; limitations: string; sourceFile: string; predictionSha256: string };
};
interface Props { activeModel: ActiveModelResponse | null; activeModelLoading: boolean; activeModelError: string | null }
const fmt = (n?: number) => n === undefined ? '—' : n.toFixed(3);

function CurvePlot({ curve, kind, title }: { curve: Curve; kind: 'roc' | 'pr'; title: string }) {
  const xs = kind === 'roc' ? curve.fpr ?? [] : curve.recall ?? [];
  const ys = kind === 'roc' ? curve.tpr ?? [] : curve.precision ?? [];
  if (!xs.length || xs.length !== ys.length) return <p className="text-xs text-slate-500">Curve coordinates unavailable.</p>;
  const points = xs.map((x, i) => `${12 + Math.max(0, Math.min(1, x)) * 276},${188 - Math.max(0, Math.min(1, ys[i])) * 168}`).join(' ');
  return <div><p className="mb-1 text-xs text-slate-300">{title}</p><svg viewBox="0 0 300 205" role="img" aria-label={title} className="w-full rounded bg-slate-950/70">
    <path d="M12 20V188H288" fill="none" stroke="#64748b" strokeWidth="1" />
    {kind === 'roc' && <path d="M12 188L288 20" stroke="#475569" strokeDasharray="4 4" />}
    <polyline points={points} fill="none" stroke="#38bdf8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    <text x="150" y="202" textAnchor="middle" fill="#94a3b8" fontSize="9">{kind === 'roc' ? 'False positive rate' : 'Recall'}</text>
    <text x="10" y="12" fill="#94a3b8" fontSize="9">{kind === 'roc' ? 'True positive rate' : 'Precision'}</text>
  </svg></div>;
}

function MetricTable({ rows }: { rows: Evaluation[] }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead><tr className="border-b border-slate-700 text-slate-400">{['Model','Precision','Recall','F1','Accuracy','Balanced accuracy','ROC-AUC','Average precision','Threshold'].map(x => <th className="py-2 pr-3" key={x}>{x}</th>)}</tr></thead>
    <tbody className="divide-y divide-slate-800">{rows.map(r => <tr key={r.model}><td className="py-2 pr-3 font-medium text-slate-100">{r.modelName}</td><td>{fmt(r.precision)}</td><td>{fmt(r.recall)}</td><td>{fmt(r.f1)}</td><td>{fmt(r.accuracy)}</td><td>{fmt(r.balancedAccuracy)}</td><td>{fmt(r.rocAuc)}</td><td>{fmt(r.averagePrecision)}</td><td>{r.threshold === undefined ? 'Not documented' : r.threshold.toFixed(4)}</td></tr>)}</tbody></table></div>;
}

export const ModelPerformancePage: React.FC<Props> = ({ activeModel, activeModelLoading, activeModelError }) => {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [evaluationLoading, setEvaluationLoading] = useState(true);
  const [config, setConfig] = useState('A');
  useEffect(() => {
    getMatchedCohortEvaluation<Payload>()
      .then(setData)
      .catch(e => setError(String(e)))
      .finally(() => setEvaluationLoading(false));
  }, []);
  const rows = useMemo(() => data?.results.filter(r => r.config === config) ?? [], [data, config]);
  const chart = rows.find(r => r.model === 'xgb') ?? rows[0];
  const selectedAblations = data?.ablations.filter(r => r.config === 'D_no_diameter' || r.config === 'E_no_diameter') ?? [];
  const ablationConfigs = ['D_no_diameter', 'E_no_diameter'];
  return <div className="animate-page-in space-y-5">
    <div><div className="mb-2 flex gap-2"><StatusBadge label="HISTORICAL RESEARCH EVALUATION" tone="cyan"/><StatusBadge label="MATCHED COHORT · 7,265 ROWS · 1,103 ASTEROIDS" tone="emerald"/></div><h1 className="text-2xl font-bold text-white">Model Performance</h1><p className="mt-1 text-xs text-slate-400">Saved historical prediction results. The dataset-label probability is not actual impact probability.</p></div>
    <ResearchCard><SectionHeader title="Active serving model" subtitle="Live inference metadata remains separate from historical evaluation." badge={<StatusBadge label="LIVE SERVING MODEL" tone="emerald"/>}/>
      {activeModelLoading ? <p role="status" className="text-xs text-slate-400">Loading serving-model metadata…</p> : activeModel ? <><div className="grid sm:grid-cols-2"><KeyValueRow label="Model ID" value={activeModel.model_id} mono/><KeyValueRow label="Model name" value={activeModel.model_name}/><KeyValueRow label="Model version" value={activeModel.model_version}/><KeyValueRow label="Feature configuration" value={activeModel.feature_configuration}/><KeyValueRow label="Ensemble members" value={String(activeModel.ensemble_members)}/></div><p className="mb-3 text-xs text-slate-400">{activeModel.test_evaluation.length === 0 ? 'The active-model endpoint supplies no test evaluation metrics. Historical research comparison results below are not live serving-model metrics.' : 'Evaluation metadata supplied by the active-model endpoint.'}</p><ScientificNotice>{activeModel.disclaimer}</ScientificNotice></> : <p role="status" className="text-xs text-amber-200">Active serving-model metadata unavailable{activeModelError ? `: ${activeModelError}` : '.'}</p>}
      <p className="mt-2 text-xs text-slate-400">The active E_no_diameter_xgb_bootstrap12 model was not evaluated by these historical comparisons.</p><ScientificNotice title="Historical research comparison">A–E feature configurations and model comparisons are not selectable live inference models; live classification uses E_no_diameter_xgb_bootstrap12 only.</ScientificNotice></ResearchCard>
    <ResearchCard><SectionHeader title="Feature Configurations A–E" subtitle="Historical research configurations for comparison; selection here does not change the live serving model."/><p className="text-xs text-slate-400">Historical research comparison results are distinct from live serving. Configurations B and C remain unavailable without verified prediction files.</p></ResearchCard>
    {evaluationLoading && <p role="status" className="text-sm text-slate-400">Loading matched-cohort evaluation results…</p>}
    {error && <ScientificNotice variant="warning" title="Evaluation artifacts unavailable">{error}. The dashboard could not validate its checked-in evaluation data.</ScientificNotice>}
    {data && <>
      <ResearchCard><SectionHeader title="Matched-cohort provenance" subtitle={data.source}/><div className="grid md:grid-cols-2"><KeyValueRow label="Cohort" value={data.cohort.designation}/><KeyValueRow label="Observations / asteroid IDs" value={`${data.cohort.observations.toLocaleString()} / ${data.cohort.asteroids.toLocaleString()}`}/><KeyValueRow label="Train / test asteroid counts" value={`${data.cohort.trainingAsteroids.toLocaleString()} / ${data.cohort.asteroids.toLocaleString()}`}/><KeyValueRow label="Processed cohort SHA-256" value={data.cohort.processedSha256} mono/></div><ScientificNotice variant="warning">{data.disclosure}</ScientificNotice><p className="mt-2 text-xs text-slate-400">Artifact hashes, source filenames, split manifests, and evaluation reports are recorded in backend/results/evaluation/matched_cohort/source_hashes.json.</p></ResearchCard>
      <ResearchCard><SectionHeader title="Standard historical comparisons" subtitle="A/D/E matched-cohort research predictions; threshold metrics use the authoritative training-OOF threshold report."/><div className="mb-4 flex flex-wrap gap-2">{['A','B','C','D','E'].map(c => <button key={c} onClick={() => setConfig(c)} className={`rounded border px-3 py-1.5 text-xs ${config === c ? 'border-cyan-400 bg-cyan-950 text-cyan-100' : 'border-slate-700 text-slate-300'}`}>Configuration {c}{['A','D','E'].includes(c) ? '' : ' · unavailable'}</button>)}</div>{rows.length ? <><MetricTable rows={rows}/><div className="mt-3 grid gap-2 md:grid-cols-2">{rows.map(r=><p key={r.model} className="break-all rounded border border-slate-800 p-2 text-[10px] text-slate-500">{r.modelName} · {r.sourceFile} · SHA-256 {r.sourceSha256} · threshold {r.threshold?.toFixed(6)} ({r.thresholdSource})</p>)}</div></> : <p className="text-sm text-amber-200">Configuration {config} unavailable: {data.unavailable[config] ?? 'No verified prediction files.'}</p>}</ResearchCard>
      {chart && <><div className="grid gap-4 lg:grid-cols-3"><ResearchCard><SectionHeader title="Confusion matrix" subtitle={`${chart.config} · ${chart.modelName} · ${chart.observations.toLocaleString()} observations · ${chart.asteroids.toLocaleString()} asteroids`}/>{chart.confusion ? <div className="grid grid-cols-2 gap-2 text-center text-xs">{[['True negative',chart.confusion.tn],['False positive',chart.confusion.fp],['False negative',chart.confusion.fn],['True positive',chart.confusion.tp]].map(([k,v])=><div key={k} className="rounded border border-slate-700 bg-slate-950 p-3"><p className="text-slate-400">{k}</p><strong className="text-lg text-white">{v}</strong></div>)}</div> : <p className="text-xs text-slate-400">Threshold-dependent confusion matrix unavailable.</p>}</ResearchCard><ResearchCard><SectionHeader title="ROC curve" subtitle={`ROC-AUC ${chart.rocAuc.toFixed(4)} · ${chart.config} ${chart.modelName}`}/><CurvePlot curve={chart.roc} kind="roc" title="Matched-cohort ROC coordinates"/></ResearchCard><ResearchCard><SectionHeader title="Precision–Recall curve" subtitle={`Average Precision ${chart.averagePrecision.toFixed(4)} · ${chart.config} ${chart.modelName}`}/><CurvePlot curve={chart.pr} kind="pr" title="Matched-cohort precision–recall coordinates"/></ResearchCard></div><ResearchCard><SectionHeader title="False-negative analysis" subtitle={`${chart.config} · ${chart.modelName} · training-OOF threshold ${chart.threshold?.toFixed(4) ?? 'unavailable'}`}/><div className="grid sm:grid-cols-3"><KeyValueRow label="False negatives" value={String(chart.falseNegativeCount ?? 'Unavailable')}/><KeyValueRow label="False-negative rate" value={fmt(chart.falseNegativeRate)}/><KeyValueRow label="Threshold source" value={chart.thresholdSource ?? 'Unavailable'}/></div></ResearchCard></>}
      <ResearchCard><SectionHeader title="No-diameter ablation research" subtitle="Ranking metrics and score curves are shown. Predicted-class thresholds are not inferred; confusion matrices remain unavailable."/>{ablationConfigs.map(cfg=><div key={cfg} className="mb-5 border-b border-slate-800 pb-4"><h3 className="mb-2 text-sm font-semibold text-white">{cfg}</h3><MetricTable rows={selectedAblations.filter(r=>r.config===cfg)}/><div className="mt-3 grid gap-4 md:grid-cols-2">{selectedAblations.filter(r=>r.config===cfg).map(r=><div key={r.model}><p className="mb-1 break-all text-[10px] text-slate-500">{r.modelName} · {r.observations.toLocaleString()} observations · {r.asteroids.toLocaleString()} asteroids · {r.sourceFile} · SHA-256 {r.sourceSha256}</p><CurvePlot curve={r.roc} kind="roc" title={`ROC-AUC ${r.rocAuc.toFixed(4)}`}/><CurvePlot curve={r.pr} kind="pr" title={`Average Precision ${r.averagePrecision.toFixed(4)}`}/></div>)}</div></div>)}</ResearchCard>
      <ResearchCard><SectionHeader title="Calibration research" subtitle="Separate grouped calibration fit/test cohort; not live serving-model validation."/><p className="mb-3 text-xs text-slate-300">{data.calibration.method}; evaluation cohort: 1,103 asteroid IDs. Metrics below are verified from the calibration protocol report.</p><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="text-slate-400">{['Variant','ROC-AUC','Average precision','Brier score','Log loss','ECE'].map(x=><th className="py-2 pr-3" key={x}>{x}</th>)}</tr></thead><tbody>{data.calibration.variants.filter(v=>v.variant==='raw'||v.variant==='platt').map(v=><tr key={v.variant} className="border-t border-slate-800"><td className="py-2 pr-3">{v.variant}</td><td>{fmt(v.rocAuc)}</td><td>{fmt(v.averagePrecision)}</td><td>{fmt(v.brierScore)}</td><td>{fmt(v.logLoss)}</td><td>{fmt(v.ece)}</td></tr>)}</tbody></table></div><p className="mt-3 text-xs text-slate-400">{data.calibration.limitations}</p><p className="mt-1 break-all text-[10px] text-slate-500">Prediction file: {data.calibration.sourceFile} · SHA-256: {data.calibration.predictionSha256}</p></ResearchCard>
    </>}
  </div>;
};
