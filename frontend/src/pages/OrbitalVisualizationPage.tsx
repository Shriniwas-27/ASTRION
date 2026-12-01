import React from 'react';
import { ArrowRight, Database, Orbit, Radar } from 'lucide-react';
import { KeyValueRow, ResearchCard, ScientificNotice, SectionHeader, StatusBadge } from '../components/ui/ResearchCard';
import { formatExactNumber } from '../services/datasetService';
import { BackendAsteroidDetailsResponse, BackendAsteroidOrbitResponse, BackendConnectionStatus, DatasetProvenance, PageId, SelectedRecordState } from '../types/astrion';

interface OrbitalVisualizationPageProps {
  provenance: DatasetProvenance;
  selection: SelectedRecordState;
  backendStatus: BackendConnectionStatus;
  backendAsteroidId: number | null;
  backendDetails: BackendAsteroidDetailsResponse | null;
  backendOrbit: BackendAsteroidOrbitResponse | null;
  backendOrbitLoading: boolean;
  backendOrbitError: string | null;
  backendLookupError: string | null;
  onNavigate: (page: PageId) => void;
}

const displayValue = (value: number | null | undefined, unit?: string) =>
  value === null || value === undefined ? 'Not available' : `${formatExactNumber(value, 6)}${unit ? ` ${unit}` : ''}`;

export const OrbitalVisualizationPage: React.FC<OrbitalVisualizationPageProps> = ({
  provenance, selection, backendStatus, backendAsteroidId, backendDetails, backendOrbit,
  backendOrbitLoading, backendOrbitError, backendLookupError, onNavigate,
}) => {
  const ast = selection.selectedAsteroid;
  const obs = selection.selectedObservation;
  const orbital = backendOrbit?.orbital ?? null;
  const isCsvLoaded = provenance.importStatus === 'loaded';

  return <div className="animate-page-in space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <StatusBadge label={backendOrbitLoading ? 'Loading stored parameters' : orbital ? 'Stored parameters available' : 'No stored orbit response'} tone={orbital ? 'emerald' : 'slate'} />
          {backendAsteroidId !== null && <StatusBadge label={`Backend asteroid ${backendAsteroidId}`} tone="violet" />}
          {ast && obs && <StatusBadge label={`Local CSV · ${ast.name} · row #${obs.sourceRowIndex}`} tone="cyan" />}
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Orbital Parameters</h1>
        <p className="mt-1 text-xs text-slate-400">Stored catalogue values for the explicitly selected backend asteroid, kept separate from local CSV approach observations.</p>
      </div>
      <button type="button" onClick={() => onNavigate('search')} className="inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 hover:bg-amber-500/20">Open Asteroid Search <ArrowRight className="h-3.5 w-3.5" /></button>
    </div>

    <ResearchCard>
      <SectionHeader title="Stored backend orbital parameters" subtitle={backendDetails ? `${backendDetails.name ?? 'Name unavailable'} · asteroid ID ${backendDetails.asteroid_id}` : 'Select a backend catalogue asteroid to retrieve stored parameters.'} badge={<Orbit className="h-4 w-4 text-amber-300" />} />
      {backendOrbitLoading ? <p role="status" className="rounded-lg border border-amber-500/20 bg-amber-950/10 p-4 text-xs text-amber-100">Loading stored orbital data…</p>
        : backendStatus === 'unavailable' && backendAsteroidId === null ? <p role="status" className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-300">Backend unavailable. Stored orbital parameters cannot be retrieved; local CSV content remains available below.</p>
          : backendLookupError && backendAsteroidId === null ? <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/10 p-4 text-xs text-rose-200">Catalogue lookup failed: {backendLookupError}</p>
            : backendAsteroidId === null ? <div className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-300">No backend asteroid selected. Choose one through Backend Catalogue Lookup to see its stored orbital record.</div>
              : backendDetails?.orbital === null && !backendOrbit ? <p role="status" className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-300">No verified orbital record is stored for this asteroid.</p>
                : backendOrbitError ? <p role="alert" className="rounded-lg border border-amber-500/25 bg-amber-950/10 p-4 text-xs text-amber-100">Orbital data unavailable: {backendOrbitError}</p>
                : !backendOrbit ? <p role="status" className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-300">{backendDetails?.orbital === null ? 'No verified orbital record is stored for this asteroid.' : 'No orbital response is available for the selected asteroid.'}</p>
                  : <>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <Parameter label="MOID" value={displayValue(orbital?.moid, 'AU')} />
                      <Parameter label="Eccentricity" value={displayValue(orbital?.eccentricity)} />
                      <Parameter label="Inclination" value={displayValue(orbital?.inclination, 'degrees')} />
                      <Parameter label="Semi-major axis" value={displayValue(orbital?.semi_major_axis, 'AU')} />
                      <Parameter label="Perihelion distance" value={displayValue(orbital?.perihelion_distance, 'AU')} />
                      <Parameter label="Orbital period" value={displayValue(orbital?.orbital_period, 'days')} />
                    </div>
                    <div className="mt-4 grid gap-x-6 sm:grid-cols-2">
                      <KeyValueRow label="Orbit epoch" value={orbital?.orbit_epoch ?? 'Not available'} />
                      <KeyValueRow label="Data source" value={orbital?.source ?? 'Not available'} />
                      <KeyValueRow label="Retrieved at" value={orbital?.retrieved_at ?? 'Not available'} />
                    </div>
                    {backendOrbit.disclaimer && <ScientificNotice>{backendOrbit.disclaimer}</ScientificNotice>}
                  </>}
      <ScientificNotice title="Stored values only" variant="warning">This page summarizes returned orbital parameters. It does not calculate or display an asteroid orbit, Earth orbit, encounter path, collision trajectory, or future close approach. The API does not provide the full orbital elements, ephemeris, or verified reference frame needed for propagation.</ScientificNotice>
    </ResearchCard>

    <div className="grid gap-6 xl:grid-cols-2">
      <ResearchCard>
        <SectionHeader title="Local CSV approach observation" subtitle="Historical/local dataset content, independent of backend orbital records." badge={<Radar className="h-4 w-4 text-amber-300" />} />
        {ast && obs ? <>
          <KeyValueRow label="Asteroid ID" value={ast.id} mono />
          <KeyValueRow label="Asteroid name" value={ast.name} />
          <KeyValueRow label="Local CSV source row" value={`#${obs.sourceRowIndex}`} mono />
          <KeyValueRow label="Dataset label" value={obs.hazardous === null ? 'Not available' : obs.hazardous ? 'Hazardous-labelled' : 'Non-hazardous'} />
          <KeyValueRow label="Relative velocity" value={displayValue(obs.relativeVelocity, 'km/h')} />
          <KeyValueRow label="Miss distance" value={displayValue(obs.missDistance, 'km')} />
          <KeyValueRow label="Observation source" value={provenance.fileName ?? 'Local uploaded dataset'} />
        </> : <p className="rounded-lg border border-dashed border-slate-800 p-4 text-xs text-slate-400">No local CSV observation is selected. Select one from Asteroid Search to inspect its recorded approach measurements.</p>}
        <p className="mt-3 text-[11px] leading-relaxed text-slate-400">Recorded miss distance is not interchangeable with MOID. These observation values do not describe a predicted future encounter.</p>
      </ResearchCard>

      <ResearchCard>
        <SectionHeader title="Data availability and definitions" subtitle="Research context kept distinct from live stored backend values." badge={<Database className="h-4 w-4 text-amber-300" />} />
        <KeyValueRow label="Local CSV" value={isCsvLoaded ? 'Loaded' : 'Not loaded'} />
        <KeyValueRow label="Backend catalogue" value={backendStatus === 'connected' ? 'Connected' : backendStatus === 'checking' ? 'Checking' : 'Unavailable'} />
        <KeyValueRow label="Orbital propagation" value="Not implemented" muted />
        <KeyValueRow label="Reference frame / ephemeris" value="Not supplied by this API" muted />
        <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-300">
          <li><strong className="text-white">Eccentricity:</strong> describes orbit shape and has no unit.</li>
          <li><strong className="text-white">MOID:</strong> minimum geometric distance between two osculating orbits; distinct from a recorded miss distance.</li>
          <li><strong className="text-white">Epoch:</strong> time associated with the stored orbital solution.</li>
        </ul>
      </ResearchCard>
    </div>
  </div>;
};

const Parameter: React.FC<{ label: string; value: string }> = ({ label, value }) => <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 font-mono-tabular text-sm text-slate-100">{value}</p></div>;
