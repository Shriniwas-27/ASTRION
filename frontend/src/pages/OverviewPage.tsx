import React from 'react';
import {
  Cpu,
  Database,
  FileCheck2,
  GitBranch,
  Globe2,
  Layers,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { DatasetLoaderBanner } from '../components/DatasetLoaderBanner';
import {
  KeyValueRow,
  ResearchCard,
  ScientificNotice,
  SectionHeader,
  StatusBadge,
} from '../components/ui/ResearchCard';
import {
  ILLUSTRATIVE_PROJECT_ACTIVITY,
  PLANNED_MODELS,
  REFERENCE_DATASET_AUDIT,
} from '../data/researchMetadata';
import {
  DatasetProvenance,
  PageId,
  SelectedRecordState,
} from '../types/astrion';

interface OverviewPageProps {
  provenance: DatasetProvenance;
  selection: SelectedRecordState;
  onUploadFile: (file: File) => void;
  onNavigate: (page: PageId) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  provenance,
  selection,
  onUploadFile,
  onNavigate,
}) => {
  const isLoaded = provenance.importStatus === 'loaded';
  const totalObs = provenance.totalObservations ?? REFERENCE_DATASET_AUDIT.totalObservations;
  const uniqueIds = provenance.uniqueAsteroidCount ?? REFERENCE_DATASET_AUDIT.uniqueAsteroidIds;
  const hazardousObs =
    provenance.hazardousObservations ?? REFERENCE_DATASET_AUDIT.hazardousObservations;
  const nonHazardousObs =
    provenance.nonHazardousObservations ?? REFERENCE_DATASET_AUDIT.nonHazardousObservations;

  const hazardousPct = totalObs > 0 ? (hazardousObs / totalObs) * 100 : 9.73;
  const nonHazardousPct = totalObs > 0 ? (nonHazardousObs / totalObs) * 100 : 90.27;

  return (
    <div className="animate-page-in space-y-6">
      <section className="stitch-overview-banner rounded border border-slate-800 bg-[#1c1813] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="stitch-overview-icon">✺</div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">Dataset Diagnostic &amp; Model Architecture Overview</h1>
                <StatusBadge label={isLoaded ? 'ORIGINAL CSV' : 'REFERENCE AUDIT'} tone="amber" />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Static audit of the original Near-Earth Object observation dataset. Values shown are project dataset statistics, not live NASA telemetry.
              </p>
            </div>
          </div>
          <div className="stitch-overview-status">
            <span className="stitch-status-pip" />
            {isLoaded ? 'Original dataset loaded · backend integration pending' : 'Original dataset awaiting file · backend integration pending'}
          </div>
        </div>
      </section>

      {/* Verified Original Dataset Statistics */}
      <div>
        <div className="mb-3 hidden flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
            Original Dataset Summary (Not Live NASA Data)
          </h2>
          <span className="text-[11px] text-slate-400">
            Observations and unique asteroid identities tracked separately
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ResearchCard className="border-cyan-500/20">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total observations (row-level)</span>
              <Layers className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              <AnimatedCounter value={totalObs} />
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Close-approach / observation rows in original CSV
            </p>
          </ResearchCard>

          <ResearchCard className="border-violet-500/20">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Unique asteroids (asteroid-level)</span>
              <Globe2 className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              <AnimatedCounter value={uniqueIds} />
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Distinct asteroid IDs · {REFERENCE_DATASET_AUDIT.hazardousAsteroids.toLocaleString('en-US')}{' '}
              hazardous ({REFERENCE_DATASET_AUDIT.hazardousAsteroidPercent.toFixed(2)}% of asteroids)
            </p>
          </ResearchCard>

          <ResearchCard className="border-amber-500/20">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Hazardous-labelled observations (row-level)</span>
              <Radar className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-200">
              <AnimatedCounter value={hazardousObs} />
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {hazardousPct.toFixed(2)}% of observations (dataset label, not impact probability)
            </p>
          </ResearchCard>

          <ResearchCard className="border-emerald-500/20">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Non-hazardous observations (row-level)</span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-200">
              <AnimatedCounter value={nonHazardousObs} />
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {nonHazardousPct.toFixed(2)}% of observations in original project CSV
            </p>
          </ResearchCard>
        </div>
      </div>

      {/* Distribution + Provenance Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Class Distribution Chart */}
        <ResearchCard>
          <SectionHeader
            title="Dataset Class Distribution"
            subtitle="Target balance shown separately for observations (rows) and for unique asteroids, from the original project dataset (neo.csv)."
            badge={<StatusBadge label="Original Dataset" tone="cyan" />}
          />

          <div className="space-y-4">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Observation-level (rows)
            </p>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">Non-hazardous observations</span>
                <span className="font-mono-tabular text-slate-300">
                  {nonHazardousObs.toLocaleString('en-US')} ({nonHazardousPct.toFixed(2)}%)
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-800">
                <div
                  className="animate-bar-grow h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                  style={{ width: `${nonHazardousPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-amber-200">Hazardous-labelled observations</span>
                <span className="font-mono-tabular text-amber-300">
                  {hazardousObs.toLocaleString('en-US')} ({hazardousPct.toFixed(2)}%)
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-800">
                <div
                  className="animate-bar-grow h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500"
                  style={{ width: `${hazardousPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Asteroid-level (unique asteroid IDs · reference audit)
            </p>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">Non-hazardous asteroids</span>
                <span className="font-mono-tabular text-slate-300">
                  {REFERENCE_DATASET_AUDIT.nonHazardousAsteroids.toLocaleString('en-US')} (
                  {REFERENCE_DATASET_AUDIT.nonHazardousAsteroidPercent.toFixed(2)}%)
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-800">
                <div
                  className="animate-bar-grow h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                  style={{ width: `${REFERENCE_DATASET_AUDIT.nonHazardousAsteroidPercent}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-amber-200">Hazardous-labelled asteroids</span>
                <span className="font-mono-tabular text-amber-300">
                  {REFERENCE_DATASET_AUDIT.hazardousAsteroids.toLocaleString('en-US')} (
                  {REFERENCE_DATASET_AUDIT.hazardousAsteroidPercent.toFixed(2)}%)
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-800">
                <div
                  className="animate-bar-grow h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500"
                  style={{ width: `${REFERENCE_DATASET_AUDIT.hazardousAsteroidPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-5">
            <ScientificNotice>
              Approximately {hazardousPct.toFixed(2)}% of observations (rows) carry a
              dataset-defined hazardous label, while {REFERENCE_DATASET_AUDIT.hazardousAsteroidPercent.toFixed(2)}%
              of unique asteroids ({REFERENCE_DATASET_AUDIT.hazardousAsteroids.toLocaleString('en-US')} of{' '}
              {REFERENCE_DATASET_AUDIT.uniqueAsteroidIds.toLocaleString('en-US')}) are hazardous-labelled.
              Each asteroid has a consistent hazard label across all of its observations, so the
              two percentages describe different units and are not interchangeable. This
              prevalence reflects class imbalance in the source dataset—not an asteroid collision
              or impact probability.
            </ScientificNotice>
          </div>
        </ResearchCard>

        {/* Dataset Provenance */}
        <ResearchCard>
          <SectionHeader
            title="Dataset Provenance"
            subtitle="Audit metadata and cryptographic verification status for the original source file."
            badge={
              <StatusBadge
                label={isLoaded ? 'CSV Verified' : 'Awaiting CSV'}
                tone={isLoaded ? 'emerald' : 'amber'}
              />
            }
          />

          <div className="divide-y divide-slate-800/60">
            <KeyValueRow
              label="Dataset import status"
              value={
                isLoaded
                  ? `Loaded (${provenance.fileName})`
                  : provenance.importStatus === 'loading'
                    ? 'Parsing CSV...'
                    : 'Not loaded in active browser session'
              }
            />
            <KeyValueRow
              label="Reference audit counts"
              value={`${REFERENCE_DATASET_AUDIT.totalObservations.toLocaleString('en-US')} observations · ${REFERENCE_DATASET_AUDIT.uniqueAsteroidIds.toLocaleString('en-US')} unique asteroid IDs`}
              mono
            />
            <KeyValueRow
              label="Repeated-asteroid label consistency"
              value={
                isLoaded
                  ? `${provenance.conflictingIdCount ?? 0} repeated asteroid IDs with conflicting labels`
                  : `${REFERENCE_DATASET_AUDIT.conflictingIdsCount} repeated asteroid IDs with conflicting labels (reference audit)`
              }
              mono
            />
            <KeyValueRow
              label="Dataset SHA-256 identifier"
              value={
                provenance.sha256 ? (
                  <span className="break-all text-[11px] text-emerald-300">
                    {provenance.sha256}
                  </span>
                ) : (
                  'Unavailable — calculated only from actual original CSV bytes'
                )
              }
              mono={Boolean(provenance.sha256)}
              muted={!provenance.sha256}
            />
          </div>
        </ResearchCard>
      </div>

      {/* Selected Record Provenance + Data Source Status */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Selected Record Provenance"
            subtitle="Source-row lineage of the currently active asteroid and observation."
            action={
              <button
                type="button"
                onClick={() => onNavigate(selection.selectedObservation ? 'info' : 'search')}
                className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                {selection.selectedObservation ? 'View profile →' : 'Go to Asteroid Search →'}
              </button>
            }
          />

          {selection.selectedAsteroid && selection.selectedObservation ? (
            <div>
              <KeyValueRow
                label="Dataset name"
                value={provenance.fileName ?? REFERENCE_DATASET_AUDIT.fileName}
                mono
              />
              <KeyValueRow
                label="Source CSV row"
                value={`Row #${selection.selectedObservation.sourceRowIndex}`}
                mono
              />
              <KeyValueRow
                label="Original asteroid ID"
                value={selection.selectedObservation.id}
                mono
              />
              <KeyValueRow
                label="Source record"
                value={`${selection.selectedObservation.name} (${
                  selection.selectedObservation.hazardous === true
                    ? 'Hazardous-labelled'
                    : selection.selectedObservation.hazardous === false
                      ? 'Non-hazardous-labelled'
                      : 'Label unavailable'
                })`}
              />
              <KeyValueRow
                label="Record origin"
                value={selection.selectedObservation.recordOrigin}
              />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-800 bg-slate-900/40 p-4 text-xs leading-relaxed text-slate-400">
              No asteroid record currently selected. Select an asteroid from Asteroid Search to
              view its source-record provenance.
            </div>
          )}
        </ResearchCard>

        {/* Data-source Status */}
        <ResearchCard>
          <SectionHeader
            title="Data-Source Status"
            subtitle="Current availability of dataset inputs and planned external astronomical catalogs."
          />
          <div className="space-y-2.5">
            {[
              {
                name: 'Original Project CSV (neo.csv)',
                desc: 'Initial dataset observations and target labels',
                status: isLoaded ? 'Loaded in browser session' : 'Awaiting original CSV file',
                tone: isLoaded ? ('emerald' as const) : ('amber' as const),
              },
              {
                name: 'NASA/JPL Small-Body Database (SBDB)',
                desc: 'Orbital elements, reference epochs, physical parameters',
                status: 'Planned — Not connected',
                tone: 'slate' as const,
              },
              {
                name: 'NASA/JPL Close Approach Data (CAD)',
                desc: 'Close-approach events, distances, and relative velocities',
                status: 'Planned — Not connected',
                tone: 'slate' as const,
              },
              {
                name: 'ESA NEOCC',
                desc: 'Independent external validation catalog',
                status: 'Planned — Not connected',
                tone: 'slate' as const,
              },
            ].map((src) => (
              <div
                key={src.name}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/45 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <Database className="h-4 w-4 text-slate-400" />
                  <div>
                    <p className="text-xs font-medium text-slate-200">{src.name}</p>
                    <p className="text-[11px] text-slate-400">{src.desc}</p>
                  </div>
                </div>
                <StatusBadge label={src.status} tone={src.tone} />
              </div>
            ))}
          </div>
        </ResearchCard>
      </div>

      {/* Model Development Status + Illustrative Project Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Model Development Status"
            subtitle="Planned classifier architectures for the Python ML backend."
            badge={<StatusBadge label="Training Pending" tone="amber" />}
          />

          <div className="space-y-2.5">
            {PLANNED_MODELS.map((model) => (
              <div
                key={model.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/45 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <Cpu className="h-4 w-4 text-violet-400" />
                  <div>
                    <p className="text-xs font-semibold text-slate-100">{model.name}</p>
                    <p className="text-[11px] text-slate-400">{model.role}</p>
                  </div>
                </div>
                <StatusBadge label={model.status} tone="slate" />
              </div>
            ))}
          </div>

          <p className="mt-4 rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-[11px] leading-relaxed text-slate-300">
            <GitBranch className="mr-1.5 inline h-3.5 w-3.5 text-cyan-400" />
            Evaluation will include asteroid-level group-aware validation, leakage-controlled
            feature configurations, and imbalanced-class metrics.
          </p>
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Illustrative project activity"
            subtitle="Prototype milestone log — not live or verified backend execution events."
            badge={<StatusBadge label="SAMPLE LOG" tone="violet" />}
          />

          <div className="space-y-3">
            {ILLUSTRATIVE_PROJECT_ACTIVITY.map((item) => (
              <div
                key={item.id}
                className="relative rounded-lg border border-slate-800/80 bg-slate-900/40 p-3 pl-4"
              >
                <span className="absolute bottom-3 left-0 top-3 w-0.5 rounded-full bg-violet-500/60" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-200">{item.title}</p>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                    {item.tag}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
            <FileCheck2 className="h-3.5 w-3.5" />
            Entries above are sample prototype milestones, not verified backend events.
          </p>
        </ResearchCard>
      </div>
      <DatasetLoaderBanner provenance={provenance} onUploadFile={onUploadFile} />
    </div>
  );
};
