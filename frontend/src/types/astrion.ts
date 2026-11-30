export type PageId =
  | 'overview'
  | 'search'
  | 'info'
  | 'classification'
  | 'explainability'
  | 'performance'
  | 'orbital'
  | 'uncertainty'
  | 'about';

export type HazardFilter = 'all' | 'hazardous' | 'non-hazardous';

export type SortField =
  | 'row'
  | 'id'
  | 'name'
  | 'diameterMax'
  | 'velocity'
  | 'missDistance'
  | 'observationCount';

export type SortDirection = 'asc' | 'desc';

export type FeatureConfigKey = 'A' | 'B' | 'C' | 'D' | 'E';

export type ClassificationMode = 'leakage_controlled' | 'definition_inclusive';

export type ExperimentStatus = 'planned' | 'running' | 'completed' | 'failed';

export type SourceIntegrationStatus = 'Available' | 'In progress' | 'Planned' | 'Not integrated' | 'Not connected' | 'Awaiting file';

/**
 * Exact raw observation row preserved from the original project CSV (`neo.csv`).
 * Units directly match the source CSV without implicit conversion:
 * - estDiameterMin / estDiameterMax: kilometres (km)
 * - relativeVelocity: km/s
 * - missDistance: kilometres (km)
 * - absoluteMagnitude: magnitude (H)
 */
export interface RawNeoObservation {
  sourceRowIndex: number; // 1-based data row index in original CSV
  id: string;
  name: string;
  estDiameterMin: number | null; // km
  estDiameterMax: number | null; // km
  relativeVelocity: number | null; // km/s
  missDistance: number | null; // km
  absoluteMagnitude: number | null; // mag (H)
  orbitingBody: string | null;
  sentryObject: boolean | null;
  hazardous: boolean | null;
  recordOrigin: 'Original project CSV';
  datasetIdentifier: string;
}

/**
 * Asteroid-level identity grouping all observations sharing the same `id`.
 * Never merges or averages observation values.
 */
export interface UniqueAsteroidIdentity {
  id: string;
  name: string;
  hazardousLabel: boolean | null;
  hasConflictingLabels: boolean;
  observationCount: number;
  observations: RawNeoObservation[];
}

export interface DatasetProvenance {
  fileName: string | null;
  fileSizeBytes: number | null;
  sha256: string | null;
  loadedFrom: 'public-data' | 'local-file' | 'backend-api' | null;
  importStatus: 'loaded' | 'loading' | 'not_loaded' | 'error';
  errorMessage: string | null;
  totalObservations: number | null;
  uniqueAsteroidCount: number | null;
  hazardousObservations: number | null;
  nonHazardousObservations: number | null;
  conflictingIdCount: number | null;
  loadedAtIso: string | null;
}

export interface SelectedRecordState {
  selectedAsteroid: UniqueAsteroidIdentity | null;
  selectedObservation: RawNeoObservation | null;
}

export interface FeatureConfigSpec {
  key: FeatureConfigKey;
  name: string;
  shortLabel: string;
  description: string;
  trainingStatus: 'trained' | 'planned';
  includesHAndMoid: boolean;
  includedFeatures: string[];
  excludedFeatures: string[];
}

export interface ClassificationInputForm {
  estDiameterMin: string;
  estDiameterMax: string;
  relativeVelocity: string;
  missDistance: string;
  absoluteMagnitude: string;
  moid: string;
  semiMajorAxis: string;
  eccentricity: string;
  inclination: string;
}

export interface ClassificationPayload {
  mode: ClassificationMode;
  featureConfig: FeatureConfigKey;
  sourceObservationRow: number | null;
  asteroidId: string | null;
  features: {
    est_diameter_min_km: number | null;
    est_diameter_max_km: number | null;
    relative_velocity_km_s: number | null;
    miss_distance_km: number | null;
    semi_major_axis_au?: number | null;
    eccentricity?: number | null;
    inclination_deg?: number | null;
    absolute_magnitude_h?: number | null;
    moid_au?: number | null;
  };
  excludedFeatures: string[];
}

export interface ClassificationResult {
  predictedClass: 'Hazardous' | 'Non-Hazardous';
  modelName: string;
  modelVersion: string;
  calibratedProbability: number | null;
  rawScore: number | null;
  featureConfig: FeatureConfigKey;
  uncertaintySummary: string | null;
  computedAtIso: string;
}

export interface ExternalOrbitalElements {
  provider: string;
  sourceRecordId: string;
  retrievalTimestamp: string;
  orbitalEpoch: string;
  referenceFrame: string | null;
  sourceUrl: string | null;
  semiMajorAxisAu: number | null;
  eccentricity: number | null;
  inclinationDeg: number | null;
  longitudeAscendingNodeDeg: number | null;
  argumentPerihelionDeg: number | null;
  perihelionDistanceAu: number | null;
  aphelionDistanceAu: number | null;
  orbitalPeriodDays: number | null;
  isVerified: boolean;
}

export interface ShapFeatureContribution {
  feature: string;
  featureValue: string;
  shapValue: number;
  direction: 'increases' | 'decreases';
}

export interface ShapExplanationResult {
  modelName: string;
  modelVersion: string;
  featureConfig: FeatureConfigKey;
  targetClass: string;
  evaluationSplit: string;
  explainerMethod: string;
  outputScale: 'log-odds' | 'probability' | 'margin';
  backgroundDataset: string;
  globalObservationCount: number;
  baseValue: number;
  finalOutput: number;
  contributions: ShapFeatureContribution[];
}
