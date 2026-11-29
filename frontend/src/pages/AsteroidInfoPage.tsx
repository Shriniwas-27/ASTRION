import React, { useState } from 'react';
import {
  ArrowRight,
  Database,
  Orbit,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  KeyValueRow,
  ResearchCard,
  ScientificNotice,
  SectionHeader,
  StatusBadge,
} from '../components/ui/ResearchCard';
import {
  convertKmSToKmH,
  formatExactNumber,
} from '../services/datasetService';
import {
  DatasetProvenance,
  PageId,
  RawNeoObservation,
  SelectedRecordState,
  UniqueAsteroidIdentity,
} from '../types/astrion';

interface AsteroidInfoPageProps {
  provenance: DatasetProvenance;
  selection: SelectedRecordState;
  onSelectObservation: (
    asteroid: UniqueAsteroidIdentity,
    observation: RawNeoObservation
  ) => void;
  onNavigate: (page: PageId) => void;
}

export const AsteroidInfoPage: React.FC<AsteroidInfoPageProps> = ({
  provenance,
  selection,
  onSelectObservation,
  onNavigate,
}) => {
  const [showKmHConversion, setShowKmHConversion] = useState(false);

  const asteroid = selection.selectedAsteroid;
  const observation = selection.selectedObservation;

  if (!asteroid || !observation) {
    return (
      <div className="animate-page-in space-y-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Asteroid Information
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Detailed scientific profile organized into identification, physical characteristics,
            close-approach measurements, orbital parameters, and data provenance.
          </p>
        </div>

        <ResearchCard className="py-12 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-slate-200">
            No asteroid observation selected
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
            Select an asteroid identity and source observation from Asteroid Search to inspect its
            exact CSV measurements without fabricated orbital values.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('search')}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
          >
            Open Asteroid Search
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </ResearchCard>
      </div>
    );
  }

  const convertedKmH = convertKmSToKmH(observation.relativeVelocity);

  return (
    <div className="animate-page-in space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tabular rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-300">
              ID {asteroid.id}
            </span>
            <StatusBadge
              label={
                observation.hazardous === true
                  ? 'Dataset Label: Hazardous'
                  : observation.hazardous === false
                    ? 'Dataset Label: Non-Hazardous'
                    : 'Dataset Label: Unavailable'
              }
              tone={
                observation.hazardous === true
                  ? 'amber'
                  : observation.hazardous === false
                    ? 'emerald'
                    : 'slate'
              }
            />
            <StatusBadge
              label={`CSV Row #${observation.sourceRowIndex}`}
              tone="violet"
            />
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
            {asteroid.name}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Viewing exact source observation row #{observation.sourceRowIndex} from{' '}
            {provenance.fileName ?? 'Original project CSV'}. Missing fields are shown explicitly as
            &ldquo;Not available&rdquo;.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('classification')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Load into Classification
          </button>
          <button
            type="button"
            onClick={() => onNavigate('orbital')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-600"
          >
            <Orbit className="h-3.5 w-3.5" />
            Orbital Status
          </button>
        </div>
      </div>

      {/* Multi-observation selector (never merges repeated rows) */}
      {asteroid.observationCount > 1 && (
        <ResearchCard className="border-violet-500/30 bg-violet-950/15">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-violet-200">
                Repeated Asteroid Identity ({asteroid.observationCount} source observations)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Observations sharing Asteroid ID {asteroid.id} are preserved individually and never
                averaged or merged. Select any source row below:
              </p>
            </div>
            <select
              aria-label="Select source observation row"
              value={observation.sourceRowIndex}
              onChange={(e) => {
                const rowNum = Number(e.target.value);
                const match = asteroid.observations.find(
                  (o) => o.sourceRowIndex === rowNum
                );
                if (match) onSelectObservation(asteroid, match);
              }}
              className="font-mono-tabular rounded-lg border border-violet-500/40 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {asteroid.observations.map((obs) => (
                <option key={obs.sourceRowIndex} value={obs.sourceRowIndex}>
                  CSV Row #{obs.sourceRowIndex} · v={formatExactNumber(obs.relativeVelocity, 3)} km/s
                </option>
              ))}
            </select>
          </div>
        </ResearchCard>
      )}

      {/* Identification + Physical Characteristics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Identification"
            subtitle="Asteroid-level identity and associated source observation count."
          />
          <KeyValueRow label="Asteroid ID" value={asteroid.id} mono />
          <KeyValueRow label="Asteroid Name" value={asteroid.name} />
          <KeyValueRow
            label="Consistent hazardous label"
            value={
              asteroid.hasConflictingLabels
                ? 'Conflicting labels detected'
                : asteroid.hazardousLabel === true
                  ? 'Hazardous (True)'
                  : asteroid.hazardousLabel === false
                    ? 'Non-hazardous (False)'
                    : 'Not available'
            }
          />
          <KeyValueRow
            label="Associated source observations"
            value={`${asteroid.observationCount}`}
            mono
          />
          <KeyValueRow
            label="Selected source CSV row"
            value={`Row #${observation.sourceRowIndex}`}
            mono
          />
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Physical Characteristics"
            subtitle="Exact diameter estimates (km) and absolute magnitude H (mag) from CSV."
          />
          <KeyValueRow
            label="Estimated minimum diameter"
            value={
              observation.estDiameterMin !== null
                ? `${formatExactNumber(observation.estDiameterMin, 8)} km`
                : 'Not available'
            }
            mono={observation.estDiameterMin !== null}
            muted={observation.estDiameterMin === null}
          />
          <KeyValueRow
            label="Estimated maximum diameter"
            value={
              observation.estDiameterMax !== null
                ? `${formatExactNumber(observation.estDiameterMax, 8)} km`
                : 'Not available'
            }
            mono={observation.estDiameterMax !== null}
            muted={observation.estDiameterMax === null}
          />
          <KeyValueRow
            label="Absolute magnitude (H)"
            value={
              observation.absoluteMagnitude !== null
                ? `${formatExactNumber(observation.absoluteMagnitude, 4)} mag`
                : 'Not available'
            }
            mono={observation.absoluteMagnitude !== null}
            muted={observation.absoluteMagnitude === null}
          />
          <KeyValueRow
            label="Sentry flag (source CSV)"
            value={
              observation.sentryObject === null
                ? 'Not available'
                : observation.sentryObject
                  ? 'True'
                  : 'False'
            }
            muted={observation.sentryObject === null}
          />
        </ResearchCard>
      </div>

      {/* Close-Approach Information + Orbital Parameters */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ResearchCard>
          <SectionHeader
            title="Close-Approach Information"
            subtitle="Original CSV velocity is recorded in km/s; miss distance is recorded in km."
            action={
              observation.relativeVelocity !== null && (
                <button
                  type="button"
                  onClick={() => setShowKmHConversion((v) => !v)}
                  className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
                >
                  {showKmHConversion ? 'Hide km/h' : 'Show explicit km/h'}
                </button>
              )
            }
          />
          <KeyValueRow
            label="Relative velocity (original CSV)"
            value={
              observation.relativeVelocity !== null
                ? `${formatExactNumber(observation.relativeVelocity, 6)} km/s`
                : 'Not available'
            }
            mono={observation.relativeVelocity !== null}
            muted={observation.relativeVelocity === null}
          />
          {showKmHConversion && convertedKmH !== null && (
            <KeyValueRow
              label="Converted relative velocity (× 3,600)"
              value={`${formatExactNumber(convertedKmH, 2)} km/h`}
              mono
            />
          )}
          <KeyValueRow
            label="Miss distance"
            value={
              observation.missDistance !== null
                ? `${formatExactNumber(observation.missDistance, 4)} km`
                : 'Not available'
            }
            mono={observation.missDistance !== null}
            muted={observation.missDistance === null}
          />
          <KeyValueRow
            label="Orbiting body (source CSV)"
            value={observation.orbitingBody ?? 'Not available'}
            muted={observation.orbitingBody === null}
          />
          <KeyValueRow label="Close-approach date" value="Not available" muted />
        </ResearchCard>

        <ResearchCard>
          <SectionHeader
            title="Orbital Parameters"
            subtitle="Complete Keplerian elements are absent from the original project CSV."
            badge={<StatusBadge label="External Data Not Connected" tone="slate" />}
          />
          <KeyValueRow label="Semi-major axis (a)" value="Not available" muted />
          <KeyValueRow label="Eccentricity (e)" value="Not available" muted />
          <KeyValueRow label="Inclination (i)" value="Not available" muted />
          <KeyValueRow label="Longitude of ascending node (Ω)" value="Not available" muted />
          <KeyValueRow label="Argument of perihelion (ω)" value="Not available" muted />
          <KeyValueRow label="Perihelion distance (q)" value="Not available" muted />
          <KeyValueRow label="Aphelion distance (Q)" value="Not available" muted />
          <KeyValueRow label="Orbital period & epoch" value="Not available" muted />
        </ResearchCard>
      </div>

      {/* Data Provenance */}
      <ResearchCard>
        <SectionHeader
          title="Data Provenance & External Retrieval Status"
          subtitle="Exact record lineage and external API connectivity state."
          badge={<Database className="h-4 w-4 text-cyan-400" />}
        />

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <KeyValueRow
              label="Dataset file"
              value={provenance.fileName ?? 'neo (3).csv'}
              mono
            />
            <KeyValueRow
              label="Source CSV row"
              value={`Row #${observation.sourceRowIndex}`}
              mono
            />
            <KeyValueRow label="Original asteroid ID" value={observation.id} mono />
            <KeyValueRow label="Record origin" value={observation.recordOrigin} />
            <KeyValueRow
              label="Dataset SHA-256 identifier"
              value={
                provenance.sha256 ? (
                  <span className="break-all text-[11px] text-emerald-300">
                    {provenance.sha256}
                  </span>
                ) : (
                  'Not available'
                )
              }
              mono={Boolean(provenance.sha256)}
              muted={!provenance.sha256}
            />
          </div>

          <div>
            <KeyValueRow label="NASA/JPL SBDB retrieval" value="Not connected" muted />
            <KeyValueRow label="NASA/JPL CAD retrieval" value="Not connected" muted />
            <KeyValueRow label="ESA NEOCC retrieval" value="Not connected" muted />
            <KeyValueRow label="MOID (Minimum Orbit Intersection Distance)" value="Not available" muted />
          </div>
        </div>

        <div className="mt-4">
          <ScientificNotice>
            ASTRION never infers orbital elements from diameter, velocity, or miss distance, and
            never treats miss distance as MOID.
          </ScientificNotice>
        </div>
      </ResearchCard>
    </div>
  );
};
