import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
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
  buildClassificationPayload,
  requestHazardClassification,
} from '../services/backendApi';
import {
  ClassificationInputForm,
  FeatureConfigKey,
  ClassificationPayload,
  PageId,
  SelectedRecordState,
} from '../types/astrion';

interface HazardClassificationPageProps {
  selection: SelectedRecordState;
  onNavigate: (page: PageId) => void;
}

const EMPTY_FORM: ClassificationInputForm = {
  estDiameterMin: '',
  estDiameterMax: '',
  relativeVelocity: '',
  missDistance: '',
  absoluteMagnitude: '',
  moid: '',
  semiMajorAxis: '',
  eccentricity: '',
  inclination: '',
};

const FEATURE_CONFIGS: { key: FeatureConfigKey; title: string; description: string; features: string }[] = [
  { key: 'A', title: 'Baseline', description: 'Baseline physical and encounter features.', features: 'Minimum diameter · Maximum diameter · Relative velocity · Miss distance' },
  { key: 'B', title: 'Orbital', description: 'Baseline plus verified orbital parameters when available.', features: 'Baseline + verified available orbital parameters' },
  { key: 'C', title: 'Definition-inclusive', description: 'Baseline, H, MOID, and verified available orbital parameters.', features: 'Baseline + absolute magnitude (H) · MOID · verified available orbital parameters' },
  { key: 'D', title: 'Leakage-controlled', description: 'Physical and verified orbital features; H and MOID are excluded. Default configuration.', features: 'Baseline + verified available orbital parameters · excludes H and MOID' },
  { key: 'E', title: 'Physics-informed', description: 'Config D plus validated physics-inspired derived features when implemented.', features: 'Config D + validated derived features (currently unavailable)' },
];

export const HazardClassificationPage: React.FC<HazardClassificationPageProps> = ({
  selection,
  onNavigate,
}) => {
  // Default configuration MUST be Leakage-controlled (Config D)
  const [featureConfig, setFeatureConfig] = useState<FeatureConfigKey>('D');
  const [form, setForm] = useState<ClassificationInputForm>(EMPTY_FORM);
  const [lastPayload, setLastPayload] = useState<ClassificationPayload | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [backendStatusMessage, setBackendStatusMessage] = useState<string | null>(null);

  const obs = selection.selectedObservation;
  const ast = selection.selectedAsteroid;

  // Populate available CSV fields whenever the selected observation changes
  useEffect(() => {
    if (!obs) {
      setForm(EMPTY_FORM);
      setLastPayload(null);
      setBackendStatusMessage(null);
      return;
    }
    setForm({
      estDiameterMin: obs.estDiameterMin !== null ? String(obs.estDiameterMin) : '',
      estDiameterMax: obs.estDiameterMax !== null ? String(obs.estDiameterMax) : '',
      relativeVelocity: obs.relativeVelocity !== null ? String(obs.relativeVelocity) : '',
      missDistance: obs.missDistance !== null ? String(obs.missDistance) : '',
      absoluteMagnitude: obs.absoluteMagnitude !== null ? String(obs.absoluteMagnitude) : '',
      moid: '',
      semiMajorAxis: '',
      eccentricity: '',
      inclination: '',
    });
    setLastPayload(null);
    setValidationMessage(null);
    setBackendStatusMessage(null);
  }, [obs]);

  const handleFieldChange = (field: keyof ClassificationInputForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationMessage(null);
    setBackendStatusMessage(null);

    if (
      !form.estDiameterMin.trim() ||
      !form.estDiameterMax.trim() ||
      !form.relativeVelocity.trim() ||
      !form.missDistance.trim()
    ) {
      setValidationMessage(
        'Please supply estimated minimum diameter, maximum diameter, relative velocity, and miss distance (or select an observation from Asteroid Search).'
      );
      return;
    }

    const baselineValues = [
      ['Minimum diameter', form.estDiameterMin],
      ['Maximum diameter', form.estDiameterMax],
      ['Relative velocity', form.relativeVelocity],
      ['Miss distance', form.missDistance],
    ] as const;
    for (const [label, rawValue] of baselineValues) {
      const value = Number(rawValue);
      if (!Number.isFinite(value) || value < 0) {
        setValidationMessage(`${label} must be a finite, non-negative number.`);
        return;
      }
    }
    if (Number(form.estDiameterMin) > Number(form.estDiameterMax)) {
      setValidationMessage('Minimum diameter cannot exceed maximum diameter.');
      return;
    }

    if (featureConfig === 'C' && (!form.absoluteMagnitude.trim() || !form.moid.trim())) {
      setValidationMessage('Configuration C requires H and MOID. MOID is not present in the original CSV and must come from a verified source.');
      return;
    }
    if (featureConfig === 'C' && (!Number.isFinite(Number(form.absoluteMagnitude)) || !Number.isFinite(Number(form.moid)) || Number(form.moid) < 0)) {
      setValidationMessage('Configuration C requires finite H and a finite, non-negative MOID.');
      return;
    }
    const payload = buildClassificationPayload(form, featureConfig, obs);
    setLastPayload(payload);

    const response = await requestHazardClassification(payload);
    setBackendStatusMessage(response.reason);
  };

  const isLeakageControlled = featureConfig !== 'C';

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge label="Frontend Prototype" tone="amber" />
            <StatusBadge
              label={`Config ${featureConfig} · ${FEATURE_CONFIGS.find((config) => config.key === featureConfig)?.title}`}
              tone={isLeakageControlled ? 'cyan' : 'violet'}
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Hazard Classification
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Configure leakage-controlled or definition-inclusive feature inputs and inspect the
            validated payload prepared for the Python ML backend.
          </p>
        </div>

        {ast && obs && (
          <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 px-3 py-2 text-xs">
            <p className="font-semibold text-white">{ast.name}</p>
            <p className="font-mono-tabular text-[11px] text-cyan-300">
              ID {ast.id} · CSV Row #{obs.sourceRowIndex}
            </p>
          </div>
        )}
      </div>

      {/* Feature-Configuration Selector */}
      <ResearchCard>
        <SectionHeader
          title="Feature-Configuration Mode"
          subtitle="Select a research feature set. Config D is the default; unavailable verified features are not invented."
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {FEATURE_CONFIGS.map((config) => (
            <button
              key={config.key}
              type="button"
              aria-pressed={featureConfig === config.key}
              onClick={() => {
                setFeatureConfig(config.key);
                setLastPayload(null);
                setBackendStatusMessage(null);
              }}
              className={`rounded-xl border p-4 text-left transition ${featureConfig === config.key ? 'border-cyan-500/60 bg-cyan-950/25 shadow-md shadow-cyan-950/40' : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-cyan-200">{config.key} · {config.title}</span>
                {featureConfig === config.key && <StatusBadge label="Active" tone="cyan" />}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{config.description}</p>
              <p className="mt-2 text-[11px] text-cyan-300/90">{config.features}</p>
            </button>
          ))}
        </div>

        <div className="mt-4">
          <ScientificNotice title="Why H and MOID are excluded from Leakage-Controlled Mode">
            Standard Potentially Hazardous Asteroid (PHA) definitions are directly parameterized by
            Minimum Orbit Intersection Distance (MOID ≤ 0.05 au) and Absolute Magnitude (H ≤ 22.0).
            Including H or MOID causes target-definition leakage. In Leakage-controlled mode, H and
            MOID are strictly omitted from the request payload—never silently transmitted.
          </ScientificNotice>
        </div>
      </ResearchCard>

      {/* Input Form + Output Panel */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <ResearchCard>
          <SectionHeader
            title="Observation Feature Inputs"
            subtitle={
              obs
                ? `Populated from CSV Row #${obs.sourceRowIndex} (${obs.name}).`
                : 'Enter feature values manually or select a source record from Asteroid Search.'
            }
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Estimated min diameter (km)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.estDiameterMin}
                  onChange={(e) => handleFieldChange('estDiameterMin', e.target.value)}
                  placeholder="e.g. 0.12"
                  className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Estimated max diameter (km)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.estDiameterMax}
                  onChange={(e) => handleFieldChange('estDiameterMax', e.target.value)}
                  placeholder="e.g. 0.27"
                  className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Relative velocity (km/s)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.relativeVelocity}
                  onChange={(e) => handleFieldChange('relativeVelocity', e.target.value)}
                  placeholder="e.g. 15.4"
                  className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Miss distance (km)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.missDistance}
                  onChange={(e) => handleFieldChange('missDistance', e.target.value)}
                  placeholder="e.g. 24500000"
                  className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Definition-linked fields */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300">
                  Definition-linked parameters (H &amp; MOID)
                </span>
                <StatusBadge
                  label={featureConfig === 'C' ? 'Config C only' : 'Excluded from Payload'}
                  tone={isLeakageControlled ? 'amber' : 'violet'}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Absolute magnitude H (mag)
                  </label>
                  <input
                    type="number"
                    step="any"
                    disabled={isLeakageControlled}
                    value={isLeakageControlled ? '' : form.absoluteMagnitude}
                    onChange={(e) => handleFieldChange('absoluteMagnitude', e.target.value)}
                    placeholder={
                      isLeakageControlled ? `Excluded in Config ${featureConfig}` : 'Verified H value'
                    }
                    className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    MOID (au) — external
                  </label>
                  <input
                    type="number"
                    step="any"
                    disabled={isLeakageControlled}
                    value={isLeakageControlled ? '' : form.moid}
                    onChange={(e) => handleFieldChange('moid', e.target.value)}
                    placeholder={
                      isLeakageControlled ? `Excluded in Config ${featureConfig}` : 'Requires verified external value'
                    }
                    className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
                  />
                </div>
              </div>
            </div>

            {/* Optional Orbital Parameters */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-3.5">
              <p className="mb-2 text-[11px] font-semibold text-slate-300">
                Verified Orbital Parameters (Unavailable until an external source is integrated)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Semi-major axis (au)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value=""
                    disabled
                    placeholder="Not available"
                    className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Eccentricity (e)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value=""
                    disabled
                    placeholder="Not available"
                    className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Inclination (deg)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value=""
                    disabled
                    placeholder="Not available"
                    className="font-mono-tabular w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {validationMessage && (
              <p className="rounded-lg border border-rose-500/40 bg-rose-950/20 px-3 py-2 text-xs text-rose-200">
                {validationMessage}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/50 bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30"
            >
              <ShieldAlert className="h-4 w-4" />
              Classify Asteroid (Validate Payload · Backend Pending)
            </button>
          </form>
        </ResearchCard>

        {/* Classification Output & Disclaimer */}
        <div className="space-y-6">
          <ResearchCard>
            <SectionHeader
              title="Classification Output"
              subtitle="Live predictions remain unavailable until trained Python models are connected."
              badge={<StatusBadge label="Model Not Connected" tone="amber" />}
            />

            <KeyValueRow label="Predicted class" value="Not available (model backend pending)" muted />
            <KeyValueRow label="Model name & version" value="Not connected" muted />
            <KeyValueRow
              label="Active feature configuration"
              value={`Config ${featureConfig} — ${FEATURE_CONFIGS.find((config) => config.key === featureConfig)?.title}`}
            />
            <KeyValueRow label="Calibrated probability / score" value="Not available" muted />
            <KeyValueRow label="Uncertainty estimate" value="Not available" muted />

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('explainability')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                View prediction explanation protocol
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {backendStatusMessage && (
              <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-100">
                <p className="flex items-center gap-1.5 font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Input Validation &amp; Payload Audit Complete
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  {backendStatusMessage}
                </p>
              </div>
            )}
          </ResearchCard>

          {lastPayload && (
            <ResearchCard>
              <SectionHeader
                title="Audited Request Payload"
                subtitle="Exact JSON payload constructed for the future Python backend."
              />
              <pre className="font-mono-tabular max-h-56 overflow-auto rounded-lg border border-slate-800 bg-[#050814] p-3 text-[11px] text-cyan-200">
                {JSON.stringify(lastPayload, null, 2)}
              </pre>
            </ResearchCard>
          )}

          <ScientificNotice variant="warning" title="Scientific Disclaimer">
            This interface is a frontend research prototype. Model outputs classify the original
            dataset&apos;s defined hazardous label and do <strong>not</strong> represent an actual
            collision probability, impact likelihood, or official planetary-defence risk assessment.
          </ScientificNotice>
        </div>
      </div>
    </div>
  );
};
