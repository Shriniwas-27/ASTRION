import React from 'react';
import {
  Database,
  Orbit,
  Radar,
} from 'lucide-react';
import {
  KeyValueRow,
  ResearchCard,
  ScientificNotice,
  SectionHeader,
  StatusBadge,
} from '../components/ui/ResearchCard';
import { formatExactNumber } from '../services/datasetService';
import {
  DatasetProvenance,
  ExternalOrbitalElements,
  SelectedRecordState,
} from '../types/astrion';

interface OrbitalVisualizationPageProps {
  provenance: DatasetProvenance;
  selection: SelectedRecordState;
  externalOrbit?: ExternalOrbitalElements | null;
}

export const OrbitalVisualizationPage: React.FC<OrbitalVisualizationPageProps> = ({
  provenance,
  selection,
  externalOrbit = null,
}) => {
  const ast = selection.selectedAsteroid;
  const obs = selection.selectedObservation;
  const isCsvLoaded = provenance.importStatus === 'loaded';

  const hasVerifiedElements = Boolean(
    externalOrbit &&
      externalOrbit.isVerified &&
      externalOrbit.semiMajorAxisAu !== null &&
      externalOrbit.eccentricity !== null &&
      externalOrbit.orbitalEpoch
  );

  return (
    <div className="animate-page-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge
              label={
                hasVerifiedElements
                  ? 'Verified Orbital Elements · Trajectory Unavailable'
                  : 'Awaiting verified orbital elements'
              }
              tone="amber"
            />
            {ast && obs && (
              <StatusBadge
                label={`Selected: ${ast.name} · CSV Row #${obs.sourceRowIndex}`}
                tone="cyan"
              />
            )}
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Heliocentric Orbit Visualization
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Orbital geometry requires verified Keplerian elements and an associated reference epoch
            from external astronomical catalogs.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        {/* Left: Orbital-Data Availability Panel (or Verified Orbit Canvas if connected) */}
        <ResearchCard className="flex flex-col justify-between">
          <SectionHeader
            title="Heliocentric Trajectory Status"
            subtitle="No orbital path is rendered. Verified elements alone are insufficient without an integrated trajectory propagation result."
            badge={
              <StatusBadge
                label="Orbital Trajectory: Unavailable"
                tone="slate"
              />
            }
          />

          <div className="rounded-xl border border-dashed border-slate-700/90 bg-[#060b19]/90 p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-cyan-400">
                  <Orbit className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Orbital-Data Availability Panel
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    An orbital trajectory requires verified orbital elements and an associated
                    reference epoch. These values are not available in the original project
                    dataset.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-2 rounded-lg border border-slate-800 bg-slate-900/55 p-4 sm:grid-cols-2">
                <KeyValueRow label="Orbital trajectory" value="Unavailable" muted />
                <KeyValueRow label="Semi-major axis" value="Not available" muted />
                <KeyValueRow label="Eccentricity" value="Not available" muted />
                <KeyValueRow label="Inclination" value="Not available" muted />
                <KeyValueRow label="Orbital epoch" value="Not available" muted />
                <KeyValueRow label="External orbital data" value="Not connected" muted />
              </div>

              <div className="mt-4">
                <ScientificNotice>
                  ASTRION strictly prohibits fabricating or simulating an asteroid trajectory from
                  diameter, relative velocity, or miss distance.
                </ScientificNotice>
              </div>
          </div>
        </ResearchCard>

        {/* Right: Approach-Related Measurements + Orbital Parameters */}
        <div className="space-y-6">
          <ResearchCard>
            <SectionHeader
              title="Original observation — approach-related measurements"
              subtitle="Linked directly to the currently selected source CSV observation."
              badge={<Radar className="h-4 w-4 text-cyan-400" />}
            />

            {ast && obs ? (
              <div>
                <KeyValueRow label="Selected asteroid ID" value={ast.id} mono />
                <KeyValueRow label="Selected source CSV row" value={`Row #${obs.sourceRowIndex}`} mono />
                <KeyValueRow
                  label="Original miss distance (km)"
                  value={
                    obs.missDistance !== null
                      ? `${formatExactNumber(obs.missDistance, 4)} km`
                      : 'Not available'
                  }
                  mono={obs.missDistance !== null}
                  muted={obs.missDistance === null}
                />
                <KeyValueRow
                  label="Original relative velocity (km/s)"
                  value={
                    obs.relativeVelocity !== null
                      ? `${formatExactNumber(obs.relativeVelocity, 6)} km/s`
                      : 'Not available'
                  }
                  mono={obs.relativeVelocity !== null}
                  muted={obs.relativeVelocity === null}
                />
                <KeyValueRow label="Approach date" value="Not available" muted />
                <KeyValueRow label="Observation source" value="Original project CSV" />
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-slate-800 bg-slate-900/40 p-3.5 text-xs text-slate-400">
                No source observation selected. Select an asteroid in Asteroid Search to view its
                original approach-related measurements.
              </p>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
              These measurements describe the recorded source observation—not a prediction of a
              future encounter. Miss distance is not interchangeable with MOID.
            </p>
          </ResearchCard>

          <ResearchCard>
            <SectionHeader
              title="Orbital Parameters"
              subtitle="Keplerian elements and units (populated only from verified external sources)."
            />
            <KeyValueRow
              label="Semi-major axis (a) [au]"
              value={
                externalOrbit?.semiMajorAxisAu !== null && externalOrbit?.semiMajorAxisAu !== undefined
                  ? `${externalOrbit.semiMajorAxisAu} au`
                  : 'Not available'
              }
              muted={!externalOrbit?.semiMajorAxisAu}
            />
            <KeyValueRow
              label="Eccentricity (e) [dimensionless]"
              value={
                externalOrbit?.eccentricity !== null && externalOrbit?.eccentricity !== undefined
                  ? String(externalOrbit.eccentricity)
                  : 'Not available'
              }
              muted={!externalOrbit?.eccentricity}
            />
            <KeyValueRow
              label="Inclination (i) [deg]"
              value={
                externalOrbit?.inclinationDeg !== null && externalOrbit?.inclinationDeg !== undefined
                  ? `${externalOrbit.inclinationDeg}°`
                  : 'Not available'
              }
              muted={!externalOrbit?.inclinationDeg}
            />
            <KeyValueRow label="Longitude of ascending node (Ω) [deg]" value="Not available" muted />
            <KeyValueRow label="Argument of perihelion (ω) [deg]" value="Not available" muted />
            <KeyValueRow label="Perihelion distance (q) [au]" value="Not available" muted />
            <KeyValueRow label="Aphelion distance (Q) [au]" value="Not available" muted />
            <KeyValueRow label="Orbital period [days / yr]" value="Not available" muted />
          </ResearchCard>
        </div>
      </div>

      {/* Provenance + Data Source Status + Scientific Distinctions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ResearchCard>
          <SectionHeader
            title="Orbital Data Provenance"
            subtitle="Audit fields populated when external orbital solutions are retrieved."
          />
          <KeyValueRow label="Provider" value={externalOrbit?.provider ?? 'Not available'} muted={!externalOrbit} />
          <KeyValueRow label="Source record identifier" value={externalOrbit?.sourceRecordId ?? 'Not available'} muted={!externalOrbit} />
          <KeyValueRow label="Retrieval timestamp" value={externalOrbit?.retrievalTimestamp ?? 'Not available'} muted={!externalOrbit} />
          <KeyValueRow label="Orbital solution epoch" value={externalOrbit?.orbitalEpoch ?? 'Not available'} muted={!externalOrbit} />
          <KeyValueRow label="Reference frame" value={externalOrbit?.referenceFrame ?? 'Not available'} muted={!externalOrbit?.referenceFrame} />
          <KeyValueRow label="Units" value={externalOrbit ? 'au, deg, days' : 'Not available'} muted={!externalOrbit} />
          <KeyValueRow label="Source URL / API provenance" value={externalOrbit?.sourceUrl ?? 'Not available'} muted={!externalOrbit?.sourceUrl} />
          <KeyValueRow label="Supplied vs. derived status" value="Not available" muted />
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Data Source Status"
            subtitle="Live connection state across internal and external astronomical sources."
            badge={<Database className="h-4 w-4 text-cyan-400" />}
          />
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs">
              <span className="text-slate-200">Original project CSV</span>
              <StatusBadge
                label={isCsvLoaded ? 'Available' : 'Available (Load CSV)'}
                tone={isCsvLoaded ? 'emerald' : 'cyan'}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs">
              <span className="text-slate-200">NASA/JPL SBDB</span>
              <StatusBadge label="Not connected" tone="slate" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs">
              <span className="text-slate-200">NASA/JPL CAD</span>
              <StatusBadge label="Not connected" tone="slate" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs">
              <span className="text-slate-200">ESA NEOCC</span>
              <StatusBadge label="Not connected" tone="slate" />
            </div>
          </div>
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Scientific Distinctions"
            subtitle="Quantities below are distinct and never treated as interchangeable."
          />
          <ul className="space-y-2 text-[11px] leading-relaxed text-slate-300">
            <li>
              <strong className="text-white">Orbital elements:</strong> Six Keplerian parameters
              describing heliocentric orbit shape and orientation.
            </li>
            <li>
              <strong className="text-white">Orbital reference epoch:</strong> Specific timestamp at
              which osculating orbital elements are valid.
            </li>
            <li>
              <strong className="text-white">Close-approach event:</strong> A specific timed
              encounter between an NEO and a planetary body.
            </li>
            <li>
              <strong className="text-white">Miss distance:</strong> Nominal encounter separation at
              a single close-approach observation.
            </li>
            <li>
              <strong className="text-white">Relative velocity:</strong> Encounter speed (km/s) at
              close approach.
            </li>
            <li>
              <strong className="text-white">MOID:</strong> Geometric minimum distance between two
              osculating orbits, independent of planetary phase.
            </li>
          </ul>
        </ResearchCard>
      </div>
    </div>
  );
};
