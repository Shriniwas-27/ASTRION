import {
  DatasetProvenance,
  RawNeoObservation,
  UniqueAsteroidIdentity,
} from '../types/astrion';

export interface ParsedDatasetResult {
  observations: RawNeoObservation[];
  asteroids: UniqueAsteroidIdentity[];
  asteroidById: Map<string, UniqueAsteroidIdentity>;
  provenance: DatasetProvenance;
}

/**
 * Computes lowercase hex SHA-256 directly from the raw CSV file bytes.
 */
export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto SubtleCrypto API is unavailable in this environment.');
  }
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function parseNullableNumber(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'nan' || trimmed.toLowerCase() === 'null') {
    return null;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function parseNullableBoolean(raw: string | undefined): boolean | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'true' || trimmed === '1' || trimmed === 'yes') return true;
  if (trimmed === 'false' || trimmed === '0' || trimmed === 'no') return false;
  return null;
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/^\ufeff/, '').replace(/\s+/g, '_');
}

/**
 * Parses raw CSV bytes from the original NEO dataset without altering or converting values.
 */
export async function parseNeoCsvBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  loadedFrom: 'public-data' | 'local-file' | 'backend-api'
): Promise<ParsedDatasetResult> {
  const sha256 = await computeSha256Hex(buffer);
  const text = new TextDecoder('utf-8').decode(buffer);

  // Guard against HTML fallback responses from dev server
  const leading = text.slice(0, 200).trim().toLowerCase();
  if (leading.startsWith('<!doctype html') || leading.startsWith('<html')) {
    throw new Error('Received HTML instead of CSV data.');
  }

  const lines = text.split(/\r?\n/);
  if (lines.length < 2) {
    throw new Error('CSV file contains no observation rows.');
  }

  const headerLine = lines[0];
  const headers = parseCsvLine(headerLine).map(normalizeHeader);

  const idx = {
    id: headers.indexOf('id'),
    name: headers.indexOf('name'),
    estMin: headers.indexOf('est_diameter_min'),
    estMax: headers.indexOf('est_diameter_max'),
    velocity: headers.indexOf('relative_velocity'),
    missDistance: headers.indexOf('miss_distance'),
    orbitingBody: headers.indexOf('orbiting_body'),
    sentryObject: headers.indexOf('sentry_object'),
    absoluteMagnitude: headers.indexOf('absolute_magnitude'),
    hazardous: headers.indexOf('hazardous'),
  };

  if (idx.id === -1 || idx.hazardous === -1) {
    throw new Error(
      'CSV schema mismatch: expected at least id and hazardous columns.'
    );
  }

  const observations: RawNeoObservation[] = [];
  const grouped = new Map<
    string,
    {
      id: string;
      name: string;
      hazardousValues: Set<boolean>;
      observations: RawNeoObservation[];
    }
  >();

  let hazardousObservations = 0;
  let nonHazardousObservations = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const rawLine = lines[i];
    if (!rawLine || !rawLine.trim()) continue;

    const cols = parseCsvLine(rawLine);
    const id = (cols[idx.id] ?? '').trim();
    const name = (cols[idx.name] ?? '').trim();
    if (!id) continue;

    const hazardous = parseNullableBoolean(cols[idx.hazardous]);
    if (hazardous === true) hazardousObservations += 1;
    else if (hazardous === false) nonHazardousObservations += 1;

    const obs: RawNeoObservation = {
      sourceRowIndex: i, // 1-based data row index matching CSV line - 1
      id,
      name: name || 'Not available',
      estDiameterMin: idx.estMin >= 0 ? parseNullableNumber(cols[idx.estMin]) : null,
      estDiameterMax: idx.estMax >= 0 ? parseNullableNumber(cols[idx.estMax]) : null,
      relativeVelocity: idx.velocity >= 0 ? parseNullableNumber(cols[idx.velocity]) : null,
      missDistance: idx.missDistance >= 0 ? parseNullableNumber(cols[idx.missDistance]) : null,
      absoluteMagnitude:
        idx.absoluteMagnitude >= 0 ? parseNullableNumber(cols[idx.absoluteMagnitude]) : null,
      orbitingBody:
        idx.orbitingBody >= 0 && cols[idx.orbitingBody]?.trim()
          ? cols[idx.orbitingBody].trim()
          : null,
      sentryObject: idx.sentryObject >= 0 ? parseNullableBoolean(cols[idx.sentryObject]) : null,
      hazardous,
      recordOrigin: 'Original project CSV',
      datasetIdentifier: sha256,
    };

    observations.push(obs);

    let entry = grouped.get(id);
    if (!entry) {
      entry = {
        id,
        name: obs.name,
        hazardousValues: new Set<boolean>(),
        observations: [],
      };
      grouped.set(id, entry);
    }
    if (hazardous !== null) {
      entry.hazardousValues.add(hazardous);
    }
    entry.observations.push(obs);
  }

  if (observations.length === 0) {
    throw new Error('No valid observation rows could be parsed from the CSV.');
  }

  let conflictingIdCount = 0;
  const asteroids: UniqueAsteroidIdentity[] = [];
  const asteroidById = new Map<string, UniqueAsteroidIdentity>();

  for (const entry of grouped.values()) {
    const hasConflict = entry.hazardousValues.size > 1;
    if (hasConflict) conflictingIdCount += 1;

    const consistentLabel =
      entry.hazardousValues.size === 1
        ? Array.from(entry.hazardousValues)[0]
        : null;

    const identity: UniqueAsteroidIdentity = {
      id: entry.id,
      name: entry.name,
      hazardousLabel: consistentLabel,
      hasConflictingLabels: hasConflict,
      observationCount: entry.observations.length,
      observations: entry.observations,
    };
    asteroids.push(identity);
    asteroidById.set(entry.id, identity);
  }

  return {
    observations,
    asteroids,
    asteroidById,
    provenance: {
      fileName,
      fileSizeBytes: buffer.byteLength,
      sha256,
      loadedFrom,
      importStatus: 'loaded',
      errorMessage: null,
      totalObservations: observations.length,
      uniqueAsteroidCount: asteroids.length,
      hazardousObservations,
      nonHazardousObservations,
      conflictingIdCount,
      loadedAtIso: new Date().toISOString(),
    },
  };
}

/**
 * Attempts to fetch a placed original CSV from `/data/neo (3).csv` or `/data/neo.csv`.
 * Returns null cleanly if no static CSV file has been staged yet.
 */
export async function tryLoadStaticDatasetCsv(): Promise<ParsedDatasetResult | null> {
  const candidates = [
    { url: '/data/neo%20(3).csv', name: 'neo (3).csv' },
    { url: '/data/neo.csv', name: 'neo.csv' },
  ];

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate.url);
      if (!response.ok) continue;
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) continue;
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength < 64) continue;
      return await parseNeoCsvBuffer(buffer, candidate.name, 'public-data');
    } catch {
      // Continue trying next candidate
    }
  }
  return null;
}

export function formatExactNumber(value: number | null | undefined, maxDecimals = 6): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not available';
  }
  return value.toLocaleString('en-US', {
    maximumFractionDigits: maxDecimals,
  });
}

export function convertKmSToKmH(kmPerSecond: number | null | undefined): number | null {
  if (kmPerSecond === null || kmPerSecond === undefined || !Number.isFinite(kmPerSecond)) {
    return null;
  }
  return kmPerSecond * 3600;
}
