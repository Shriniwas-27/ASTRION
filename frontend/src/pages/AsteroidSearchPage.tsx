import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Database,
  Eye,
  Filter,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { DatasetLoaderBanner } from '../components/DatasetLoaderBanner';
import {
  ResearchCard,
  SectionHeader,
  ScientificNotice,
  StatusBadge,
} from '../components/ui/ResearchCard';
import { formatExactNumber } from '../services/datasetService';
import {
  DatasetProvenance,
  HazardFilter,
  PageId,
  RawNeoObservation,
  SelectedRecordState,
  SortDirection,
  SortField,
  UniqueAsteroidIdentity,
  BackendConnectionStatus,
  BackendAsteroidDetailsResponse,
  BackendAsteroidOrbitResponse,
} from '../types/astrion';

interface AsteroidSearchPageProps {
  asteroids: UniqueAsteroidIdentity[];
  provenance: DatasetProvenance;
  selection: SelectedRecordState;
  onUploadFile: (file: File) => void;
  onSelectRecord: (
    asteroid: UniqueAsteroidIdentity,
    observation: RawNeoObservation
  ) => void;
  onClearSelection: () => void;
  onNavigate: (page: PageId) => void;
  backendStatus: BackendConnectionStatus;
  onBackendLookup: (asteroidId: number) => void;
  backendLookupLoading: boolean;
  backendLookupError: string | null;
  backendOrbitError: string | null;
  backendOrbitLoading?: boolean;
  backendDetails: BackendAsteroidDetailsResponse | null;
  backendOrbit: BackendAsteroidOrbitResponse | null;
  backendAsteroidId: number | null;
  backendRecordId: number | null;
  onSelectBackendAsteroid: () => void;
  onSelectBackendRecord: (recordId: number | null) => void;
}

const PAGE_SIZE = 20;

export const AsteroidSearchPage: React.FC<AsteroidSearchPageProps> = ({
  asteroids,
  provenance,
  selection,
  onUploadFile,
  onSelectRecord,
  onClearSelection,
  onNavigate,
  backendStatus,
  onBackendLookup,
  backendLookupLoading,
  backendLookupError,
  backendOrbitError,
  backendOrbitLoading = false,
  backendDetails,
  backendOrbit,
  backendAsteroidId,
  backendRecordId,
  onSelectBackendAsteroid,
  onSelectBackendRecord,
}) => {
  const [draftQuery, setDraftQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [hazardFilter, setHazardFilter] = useState<HazardFilter>('all');
  const [sortField, setSortField] = useState<SortField>('row');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedAsteroidId, setExpandedAsteroidId] = useState<string | null>(null);
  const [backendIdInput, setBackendIdInput] = useState('');
  const [backendIdValidation, setBackendIdValidation] = useState<string | null>(null);

  const handleBackendLookup = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = backendIdInput.trim();
    if (!/^\d+$/.test(trimmed) || !Number.isSafeInteger(Number(trimmed)) || Number(trimmed) <= 0) {
      setBackendIdValidation('Enter a positive whole-number asteroid catalogue ID.');
      return;
    }
    setBackendIdValidation(null);
    onBackendLookup(Number(trimmed));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQuery(draftQuery.trim());
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setDraftQuery('');
    setAppliedQuery('');
    setHazardFilter('all');
    setCurrentPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    const q = appliedQuery.toLowerCase();

    const filtered = asteroids.filter((ast) => {
      if (hazardFilter === 'hazardous' && ast.hazardousLabel !== true) return false;
      if (hazardFilter === 'non-hazardous' && ast.hazardousLabel !== false) return false;

      if (!q) return true;
      return (
        ast.id.toLowerCase().includes(q) || ast.name.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      const obsA = a.observations[0];
      const obsB = b.observations[0];
      let cmp = 0;

      switch (sortField) {
        case 'id':
          cmp = a.id.localeCompare(b.id, undefined, { numeric: true });
          break;
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
        case 'diameterMax':
          cmp = (obsA?.estDiameterMax ?? -1) - (obsB?.estDiameterMax ?? -1);
          break;
        case 'velocity':
          cmp = (obsA?.relativeVelocity ?? -1) - (obsB?.relativeVelocity ?? -1);
          break;
        case 'missDistance':
          cmp = (obsA?.missDistance ?? -1) - (obsB?.missDistance ?? -1);
          break;
        case 'observationCount':
          cmp = a.observationCount - b.observationCount;
          break;
        case 'row':
        default:
          cmp = (obsA?.sourceRowIndex ?? 0) - (obsB?.sourceRowIndex ?? 0);
          break;
      }

      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [asteroids, appliedQuery, hazardFilter, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageItems = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const isLoaded = provenance.importStatus === 'loaded';
  const isLoading = provenance.importStatus === 'loading';
  const isError = provenance.importStatus === 'error';

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Asteroid Search
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Search unique asteroid identities by ID or name and inspect individual CSV source
            observations without averaging or merging repeated rows.
          </p>
        </div>

        {selection.selectedAsteroid && (
          <div className="flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-950/25 px-3 py-2 text-xs">
            <span className="text-slate-300">
              Active:{' '}
              <strong className="text-white">{selection.selectedAsteroid.name}</strong> (Row #
              {selection.selectedObservation?.sourceRowIndex})
            </span>
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded px-1.5 py-0.5 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/20"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      <DatasetLoaderBanner provenance={provenance} onUploadFile={onUploadFile} compact />

      <ResearchCard>
        <SectionHeader title="Backend Catalogue Lookup" subtitle="Look up an asteroid by its positive integer ID in the verified backend SQLite catalogue. This is separate from local CSV search." badge={<StatusBadge label={backendStatus === 'checking' ? 'Checking connection' : backendStatus === 'connected' ? 'Backend connected' : 'Backend unavailable'} tone={backendStatus === 'connected' ? 'emerald' : 'amber'} />} />
        <form onSubmit={handleBackendLookup} className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="backend-asteroid-id">Backend asteroid catalogue ID</label>
          <input id="backend-asteroid-id" type="number" min="1" step="1" inputMode="numeric" value={backendIdInput} onChange={(e) => setBackendIdInput(e.target.value)} placeholder="Asteroid ID (e.g. 2138175)" className="min-w-[220px] flex-1 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none" />
          <button type="submit" disabled={backendStatus !== 'connected' || backendLookupLoading} className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 disabled:cursor-not-allowed disabled:opacity-50">{backendLookupLoading ? 'Looking up…' : 'Look up catalogue ID'}</button>
        </form>
        {backendIdValidation && <p role="alert" className="mt-2 text-xs text-rose-300">{backendIdValidation}</p>}
        {backendStatus === 'unavailable' && <p role="status" className="mt-3 text-xs text-amber-200">Backend unavailable. Local CSV search and upload remain available.</p>}
        {backendLookupError && <p role="alert" className="mt-3 rounded border border-rose-500/30 bg-rose-950/20 p-2 text-xs text-rose-200">{backendLookupError}</p>}
        {backendDetails && (
          <div className="mt-4 rounded-lg border border-slate-700/80 bg-slate-900/40 p-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2"><span className="font-mono-tabular text-xs text-cyan-300">ID {backendDetails.asteroid_id}</span><strong className="text-sm text-white">{backendDetails.name ?? 'Name unavailable'}</strong><StatusBadge label="Backend SQLite catalogue" tone="violet" /></div>
                <p className="mt-1 text-[11px] text-slate-400">{backendDetails.n_observations} observation(s) · stored label comes from the backend dataset.</p>
              </div>
              <button type="button" onClick={() => { onSelectBackendAsteroid(); onNavigate('classification'); }} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${backendAsteroidId === backendDetails.asteroid_id ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'}`}>{backendAsteroidId === backendDetails.asteroid_id ? 'Selected for classification' : 'Select for classification'}</button>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-[11px] text-slate-400">Backend observation record ID
                <select aria-label="Backend SQLite observation record" value={backendRecordId ?? ''} onChange={(e) => { const id = Number(e.target.value); onSelectBackendRecord(e.target.value === '' ? null : Number.isSafeInteger(id) && id > 0 ? id : null); }} className="mt-1 block w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200">
                  {backendDetails.observations.length === 0 ? <option value="">No observations</option> : <option value="">Choose an observation record…</option>}
                  {backendDetails.observations.map((observation) => <option key={observation.record_id} value={observation.record_id}>record_id {observation.record_id} · velocity {formatExactNumber(observation.relative_velocity, 2)} km/h · miss {formatExactNumber(observation.miss_distance, 1)} km · label {observation.hazardous_label === null ? 'unavailable' : observation.hazardous_label}</option>)}
                </select>
              </label>
              <div className="text-[11px] text-slate-400">Orbital record
                <p className="mt-1 text-xs text-slate-200">{backendOrbitLoading ? 'Loading stored orbital record…' : backendOrbit ? `Available · ${backendOrbit.orbital.source ?? 'source unavailable'} · epoch ${backendOrbit.orbital.orbit_epoch ?? 'unavailable'}` : backendDetails.orbital === null ? 'Unavailable · no orbital record stored' : backendOrbitError ? `Unavailable · ${backendOrbitError}` : 'Orbital response unavailable.'}</p>
              </div>
            </div>
            <p className="mt-2 text-[10px] text-slate-500">Backend record_id is a SQLite key and is not the local CSV sourceRowIndex.</p>
          </div>
        )}
      </ResearchCard>

      {/* Search & Filter Controls */}
      <ResearchCard>
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={draftQuery}
              onChange={(e) => setDraftQuery(e.target.value)}
              placeholder="Search by asteroid ID (e.g. 2000433) or name (e.g. 433 Eros)..."
              className="w-full rounded-lg border border-slate-700/80 bg-slate-900/80 py-2.5 pl-9 pr-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {(draftQuery || appliedQuery) && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={!isLoaded}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Search className="h-3.5 w-3.5" />
            Search
          </button>

          <button
            type="button"
            onClick={handleClearSearch}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          >
            Reset
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Filter className="h-3.5 w-3.5" />
              Hazard label:
            </span>
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'hazardous', label: 'Hazardous-labelled' },
                { key: 'non-hazardous', label: 'Non-hazardous' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setHazardFilter(opt.key);
                  setCurrentPage(1);
                }}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                  hazardFilter === opt.key
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="sort-field" className="text-[11px] text-slate-400">
              Sort by:
            </label>
            <select
              id="sort-field"
              value={sortField}
              onChange={(e) => {
                setSortField(e.target.value as SortField);
                setCurrentPage(1);
              }}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="row">Original CSV order</option>
              <option value="id">Asteroid ID</option>
              <option value="name">Asteroid Name</option>
              <option value="observationCount">Observation count</option>
              <option value="diameterMax">Est. max diameter (first obs)</option>
              <option value="velocity">Relative velocity (first obs)</option>
              <option value="missDistance">Miss distance (first obs)</option>
            </select>
            <button
              type="button"
              onClick={() =>
                setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
              }
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
            >
              {sortDirection === 'asc' ? 'Asc ↑' : 'Desc ↓'}
            </button>
          </div>
        </div>
      </ResearchCard>

      {/* States: Loading / Error / Empty (no CSV) / No Result / Results Table */}
      {isLoading ? (
        <ResearchCard className="py-12 text-center">
          <p className="text-sm font-medium text-cyan-200">
            Indexing unique asteroid identities and source observations...
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Preserving exact CSV values and computing raw byte SHA-256.
          </p>
        </ResearchCard>
      ) : isError ? (
        <ResearchCard className="border-rose-500/40 bg-rose-950/15 py-10 text-center">
          <p className="text-sm font-semibold text-rose-300">Dataset Error</p>
          <p className="mt-1 text-xs text-slate-300">
            {provenance.errorMessage ?? 'Unable to parse CSV dataset.'}
          </p>
        </ResearchCard>
      ) : !isLoaded ? (
        <ResearchCard className="py-12 text-center">
          <Database className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-slate-200">
            Original dataset not loaded yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-400">
            ASTRION does not fabricate sample asteroid catalog rows. Load{' '}
            <code className="text-cyan-300">neo (3).csv</code> above to search all 27,423 unique
            asteroid IDs and 90,836 original source observations.
          </p>
        </ResearchCard>
      ) : filteredAndSorted.length === 0 ? (
        <ResearchCard className="py-12 text-center">
          <Search className="mx-auto h-7 w-7 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-slate-200">
            No matching asteroid identities found
          </p>
          <p className="mt-1 text-xs text-slate-400">
            No records matched query &ldquo;{appliedQuery}&rdquo; under the active filter.
          </p>
          <button
            type="button"
            onClick={handleClearSearch}
            className="mt-4 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs text-cyan-300 hover:border-cyan-500/40"
          >
            Clear filters
          </button>
        </ResearchCard>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              Showing{' '}
              <strong className="font-mono-tabular text-slate-200">
                {((safePage - 1) * PAGE_SIZE + 1).toLocaleString('en-US')}–
                {Math.min(safePage * PAGE_SIZE, filteredAndSorted.length).toLocaleString('en-US')}
              </strong>{' '}
              of{' '}
              <strong className="font-mono-tabular text-slate-200">
                {filteredAndSorted.length.toLocaleString('en-US')}
              </strong>{' '}
              unique asteroid identities
            </span>
            <span className="text-[11px] text-slate-500">
              Units verbatim from CSV: diameter (km), velocity (km/h), miss distance (km)
            </span>
          </div>

          <div className="space-y-2.5">
            {pageItems.map((ast) => {
              const firstObs = ast.observations[0];
              const isSelectedAst = selection.selectedAsteroid?.id === ast.id;
              const isExpanded = expandedAsteroidId === ast.id;

              return (
                <div
                  key={ast.id}
                  className={`rounded-xl border transition-colors ${
                    isSelectedAst
                      ? 'border-cyan-500/50 bg-cyan-950/20'
                      : 'border-slate-800/80 bg-[#0b1124]/85 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="min-w-[220px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular rounded bg-slate-800/90 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                          ID {ast.id}
                        </span>
                        <h3 className="text-sm font-semibold text-white">{ast.name}</h3>
                        <StatusBadge
                          label={
                            ast.hazardousLabel === true
                              ? 'Hazardous-labelled'
                              : ast.hazardousLabel === false
                                ? 'Non-hazardous'
                                : ast.hasConflictingLabels
                                  ? 'Conflicting labels'
                                  : 'Label unavailable'
                          }
                          tone={
                            ast.hazardousLabel === true
                              ? 'amber'
                              : ast.hazardousLabel === false
                                ? 'emerald'
                                : 'rose'
                          }
                        />
                        <StatusBadge
                          label={`${ast.observationCount} ${
                            ast.observationCount === 1 ? 'observation' : 'observations'
                          }`}
                          tone="violet"
                        />
                      </div>

                      {firstObs && (
                        <div className="mt-2.5 grid gap-x-6 gap-y-1 text-[11px] text-slate-400 sm:grid-cols-2 lg:grid-cols-4">
                          <span>
                            Diameter:{' '}
                            <strong className="font-mono-tabular text-slate-200">
                              {formatExactNumber(firstObs.estDiameterMin, 5)} –{' '}
                              {formatExactNumber(firstObs.estDiameterMax, 5)} km
                            </strong>
                          </span>
                          <span>
                            Velocity:{' '}
                            <strong className="font-mono-tabular text-slate-200">
                              {formatExactNumber(firstObs.relativeVelocity, 2)} km/h
                            </strong>
                          </span>
                          <span>
                            Miss distance:{' '}
                            <strong className="font-mono-tabular text-slate-200">
                              {formatExactNumber(firstObs.missDistance, 2)} km
                            </strong>
                          </span>
                          <span>
                            First CSV row:{' '}
                            <strong className="font-mono-tabular text-slate-200">
                              #{firstObs.sourceRowIndex}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {ast.observationCount > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAsteroidId(isExpanded ? null : ast.id)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600 hover:text-white"
                        >
                          {isExpanded ? (
                            <>
                              Hide rows <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Select observation ({ast.observationCount}){' '}
                              <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      )}

                      {firstObs && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectRecord(ast, firstObs);
                            onNavigate('info');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/25"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect Profile
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Individual source observations list for repeated IDs */}
                  {isExpanded && (
                    <div className="border-t border-slate-800/80 bg-[#070b18]/80 px-4 py-3">
                      <p className="mb-2 text-[11px] font-semibold text-slate-300">
                        Individual source observations for Asteroid ID {ast.id} (preserved verbatim,
                        never merged):
                      </p>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px]">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-1.5 pr-3">CSV Row</th>
                              <th className="py-1.5 pr-3">Est. Min–Max (km)</th>
                              <th className="py-1.5 pr-3">Rel. Velocity (km/h)</th>
                              <th className="py-1.5 pr-3">Miss Distance (km)</th>
                              <th className="py-1.5 pr-3">H (mag)</th>
                              <th className="py-1.5 pr-3">Hazardous</th>
                              <th className="py-1.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {ast.observations.map((obs) => {
                              const isCurrentRow =
                                selection.selectedObservation?.sourceRowIndex ===
                                obs.sourceRowIndex;
                              return (
                                <tr
                                  key={obs.sourceRowIndex}
                                  className={isCurrentRow ? 'bg-cyan-950/30' : ''}
                                >
                                  <td className="font-mono-tabular py-2 pr-3 text-cyan-300">
                                    #{obs.sourceRowIndex}
                                  </td>
                                  <td className="font-mono-tabular py-2 pr-3 text-slate-200">
                                    {formatExactNumber(obs.estDiameterMin, 5)} –{' '}
                                    {formatExactNumber(obs.estDiameterMax, 5)}
                                  </td>
                                  <td className="font-mono-tabular py-2 pr-3 text-slate-200">
                                    {formatExactNumber(obs.relativeVelocity, 5)}
                                  </td>
                                  <td className="font-mono-tabular py-2 pr-3 text-slate-200">
                                    {formatExactNumber(obs.missDistance, 2)}
                                  </td>
                                  <td className="font-mono-tabular py-2 pr-3 text-slate-200">
                                    {formatExactNumber(obs.absoluteMagnitude, 3)}
                                  </td>
                                  <td className="py-2 pr-3">
                                    {obs.hazardous === true
                                      ? 'True'
                                      : obs.hazardous === false
                                        ? 'False'
                                        : 'Not available'}
                                  </td>
                                  <td className="py-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSelectRecord(ast, obs);
                                        onNavigate('info');
                                      }}
                                      className="rounded border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                                    >
                                      {isCurrentRow ? 'Selected' : 'Select row'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <span className="font-mono-tabular text-xs text-slate-400">
                Page {safePage} of {totalPages.toLocaleString('en-US')}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-700 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <ScientificNotice>
            <Sparkles className="mr-1 inline h-3.5 w-3.5 text-cyan-300" />
            Selecting an asteroid and source observation preserves its exact CSV identity across{' '}
            <strong>Asteroid Information</strong>, <strong>Hazard Classification</strong>,{' '}
            <strong>Explainable AI</strong>, and <strong>Orbital Visualization</strong>.
          </ScientificNotice>
        </div>
      )}
    </div>
  );
};
