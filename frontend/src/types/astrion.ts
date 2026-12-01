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

/** Historical research configurations; not the live serving-model selector. */
export type HistoricalResearchConfig = FeatureConfigKey;
export type ServingModelId = 'E_no_diameter_xgb_bootstrap12';
export type BackendConnectionStatus = 'checking' | 'connected' | 'unavailable';

export type ClassificationMode = 'leakage_controlled' | 'definition_inclusive';

export type ExperimentStatus = 'planned' | 'running' | 'completed' | 'failed';

export type SourceIntegrationStatus = 'Available' | 'In progress' | 'Planned' | 'Not integrated' | 'Not connected' | 'Awaiting file';

/**
 * Exact raw observation row preserved from the original project CSV (`neo (3).csv`).
 * Units directly match the source CSV without implicit conversion:
 * - estDiameterMin / estDiameterMax: kilometres (km)
 * - relativeVelocity: km/h (source dataset convention; value is preserved verbatim)
 * - missDistance: kilometres (km)
 * - absoluteMagnitude: magnitude (H)
 */
export interface RawNeoObservation {
  sourceRowIndex: number; // 1-based data row index in original CSV
  id: string;
  name: string;
  estDiameterMin: number | null; // km
  estDiameterMax: number | null; // km
  relativeVelocity: number | null; // km/h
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
    relative_velocity_km_h: number | null;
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

/** API wire contracts below intentionally retain the backend's snake_case keys. */
export interface ApiHealthResponse {
  status: 'ok';
  service: string;
  model_id: ServingModelId;
  model_loaded: boolean;
  calibrator_loaded: boolean;
  database_available: boolean;
}

export interface DatasetStatistics {
  n_observations: number;
  n_asteroids: number;
  n_hazardous_asteroids: number;
  n_orbital_records: number;
  n_close_approach_records: number;
}

export interface DatasetStatsResponse {
  status: 'ok';
  stats: DatasetStatistics;
  disclaimer: string;
}

export interface ActiveModelResponse {
  status: 'ok';
  model_id: ServingModelId;
  model_name: string;
  model_version: string;
  feature_configuration: 'E_no_diameter';
  features: string[];
  ensemble_members: 12;
  calibration: string;
  test_evaluation: unknown[];
  disclaimer: string;
}

/** SQLite record_id is distinct from RawNeoObservation.sourceRowIndex. */
export interface BackendAsteroidObservation {
  record_id: number;
  relative_velocity: number | null;
  miss_distance: number | null;
  hazardous_label: number | null;
}

export interface BackendOrbitalData {
  moid: number | null;
  eccentricity: number | null;
  inclination: number | null;
  semi_major_axis: number | null;
  perihelion_distance: number | null;
  orbital_period: number | null;
  orbit_epoch: string | null;
  source: string | null;
  retrieved_at: string | null;
}

export interface BackendAsteroidDetailsResponse {
  status: 'ok';
  asteroid_id: number;
  name: string | null;
  observations: BackendAsteroidObservation[];
  n_observations: number;
  orbital: BackendOrbitalData | null;
  units: {
    relative_velocity: 'km/h';
    miss_distance: 'km';
    semi_major_axis: 'AU';
    perihelion_distance: 'AU';
    orbital_period: 'days';
  };
  disclaimer: string;
}

export interface BackendAsteroidOrbitResponse {
  status: 'ok';
  asteroid_id: number;
  orbital: BackendOrbitalData;
  units: {
    moid: 'AU';
    semi_major_axis: 'AU';
    perihelion_distance: 'AU';
    orbital_period: 'days';
    inclination: 'degrees';
  };
  disclaimer: string;
}

export interface ClassificationRequest {
  asteroid_id: number;
  model_id: ServingModelId;
}

export interface ClassificationResponse {
  status: 'ok';
  asteroid_id: number;
  name: string | null;
  n_observations: number;
  dataset_label: number | null;
  orbit_epoch: string | null;
  orbit_source: string | null;
  orbit_retrieved_at: string | null;
  predicted_class: 'Hazardous' | 'Non-Hazardous';
  model_name: string;
  model_version: string;
  model_id: ServingModelId;
  feature_configuration: 'E_no_diameter';
  target_definition: string;
  raw_score: number;
  calibrated_probability: number;
  classification_threshold: number;
  threshold_policy: string;
  predictive_entropy_nats: number;
  ensemble_disagreement_std: number;
  ensemble_members: 12;
  feature_names: string[];
  velocity_unit_expected_by_model: 'km/h';
  computation_ms: number;
  disclaimer: string;
}

export interface ShapContributionResponse {
  feature: string;
  feature_value: number;
  shap_value: number;
  direction: 'increases' | 'decreases';
}

export interface ShapResponse {
  status: 'ok';
  asteroid_id: number;
  name: string | null;
  n_observations: number;
  dataset_label: number | null;
  orbit_epoch: string | null;
  orbit_source: string | null;
  orbit_retrieved_at: string | null;
  model_id: `${ServingModelId}:member_00`;
  feature_configuration: 'E_no_diameter';
  explainer_method: 'TreeSHAP';
  output_scale: string;
  base_value: number;
  final_output_raw_margin: number;
  shap_additivity_abs_error: number;
  contributions: ShapContributionResponse[];
  interpretation_caution: string;
}

export type ApiErrorDetail =
  | string
  | { status?: string; message?: string; supported_model_id?: string; missing_features?: string[]; [key: string]: unknown }
  | Array<{ type?: string; loc?: Array<string | number>; msg?: string }>;

export interface ApiErrorResponse {
  detail?: ApiErrorDetail;
}
