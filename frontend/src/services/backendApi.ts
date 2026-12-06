import type {
  ActiveModelResponse,
  ApiErrorDetail,
  ApiHealthResponse,
  BackendAsteroidDetailsResponse,
  BackendAsteroidOrbitResponse,
  ClassificationRequest,
  ClassificationResponse,
  DatasetStatsResponse,
  ServingModelId,
  ShapResponse,
} from '../types/astrion';

export const SERVED_MODEL_ID: ServingModelId = 'E_no_diameter_xgb_bootstrap12';
const DEFAULT_API_BASE = 'http://127.0.0.1:8001';
const DEFAULT_TIMEOUT_MS = 10_000;
const SHAP_TIMEOUT_MS = 45_000;

const configuredBase = (import.meta.env.VITE_ASTRION_API_BASE as string | undefined)?.trim();
export const BACKEND_CONFIG = {
  apiBaseUrl: (configuredBase || DEFAULT_API_BASE).replace(/\/+$/, ''),
  servedModelId: SERVED_MODEL_ID,
};

export type ApiErrorKind =
  | 'http'
  | 'network'
  | 'timeout'
  | 'invalid_json'
  | 'invalid_response';

/** Stable error shape for UI state; detail preserves FastAPI's structured payload. */
export class ApiClientError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string | null;
  readonly detail: ApiErrorDetail | null;

  constructor(options: {
    kind: ApiErrorKind;
    message: string;
    status?: number | null;
    code?: string | null;
    detail?: ApiErrorDetail | null;
  }) {
    super(options.message);
    this.name = 'ApiClientError';
    this.kind = options.kind;
    this.status = options.status ?? null;
    this.code = options.code ?? null;
    this.detail = options.detail ?? null;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  timeoutMs?: number;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorFromDetail(status: number, detail: unknown): ApiClientError {
  const apiDetail = (typeof detail === 'string' || Array.isArray(detail) || record(detail)
    ? detail
    : null) as ApiErrorDetail | null;
  const detailObject = record(detail) ? detail : null;
  const code = typeof detailObject?.status === 'string' ? detailObject.status : null;
  let message = `API request failed (${status}).`;
  if (typeof detail === 'string') message = detail;
  else if (typeof detailObject?.message === 'string') message = detailObject.message;
  else if (typeof detailObject?.msg === 'string') message = detailObject.msg;
  else if (Array.isArray(detail)) {
    const first = detail.find((item): item is Record<string, unknown> => record(item));
    if (typeof first?.msg === 'string') message = first.msg;
  }
  return new ApiClientError({ kind: 'http', status, code, detail: apiDetail, message });
}

async function requestJson(path: string, options: RequestOptions = {}): Promise<unknown> {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let didTimeout = false;
  const timer = globalThis.setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  try {
    let response: Response;
    try {
      response = await fetch(`${BACKEND_CONFIG.apiBaseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
      });
    } catch (error) {
      if (didTimeout || (error instanceof DOMException && error.name === 'AbortError')) {
        throw new ApiClientError({ kind: 'timeout', message: `API request timed out after ${timeoutMs} ms.` });
      }
      throw new ApiClientError({
        kind: 'network',
        message: 'ASTRION backend is unavailable. Check that the local API is running and reachable.',
      });
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ApiClientError({
        kind: 'invalid_json',
        status: response.status,
        message: 'The API returned a response that was not valid JSON.',
      });
    }

    if (!response.ok) {
      throw errorFromDetail(response.status, record(payload) ? payload.detail : null);
    }
    return payload;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

function invalidResponse(endpoint: string): never {
  throw new ApiClientError({
    kind: 'invalid_response',
    message: `The API returned an unexpected response for ${endpoint}.`,
  });
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || isNumber(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || isString(value);
}

function isHealth(value: unknown): value is ApiHealthResponse {
  return record(value) && value.status === 'ok' && isString(value.service) &&
    value.model_id === SERVED_MODEL_ID && typeof value.model_loaded === 'boolean' &&
    typeof value.calibrator_loaded === 'boolean' && typeof value.database_available === 'boolean';
}

function isDatasetStats(value: unknown): value is DatasetStatsResponse {
  if (!record(value) || value.status !== 'ok' || !isString(value.disclaimer)) return false;
  const stats = value.stats;
  if (!record(stats)) return false;
  return ['n_observations','n_asteroids','n_hazardous_asteroids','n_orbital_records','n_close_approach_records']
    .every((key) => isNumber(stats[key]));
}

function isActiveModel(value: unknown): value is ActiveModelResponse {
  return record(value) && value.status === 'ok' && value.model_id === SERVED_MODEL_ID &&
    isString(value.model_name) && isString(value.model_version) && value.feature_configuration === 'E_no_diameter' &&
    Array.isArray(value.features) && value.features.every(isString) && value.ensemble_members === 12 &&
    isString(value.calibration) && Array.isArray(value.test_evaluation) && isString(value.disclaimer);
}

function isOrbital(value: unknown): boolean {
  return record(value) && ['moid','eccentricity','inclination','semi_major_axis','perihelion_distance','orbital_period']
    .every((key) => isNullableNumber(value[key])) &&
    ['orbit_epoch','source','retrieved_at'].every((key) => isNullableString(value[key]));
}

function isAsteroidDetails(value: unknown): value is BackendAsteroidDetailsResponse {
  if (!record(value) || value.status !== 'ok' || !Number.isInteger(value.asteroid_id) ||
      !(value.name === null || isString(value.name)) || !Array.isArray(value.observations) ||
      !Number.isInteger(value.n_observations) || !isString(value.disclaimer) || !record(value.units)) return false;
  const observationsValid = value.observations.every((item: unknown) => record(item) &&
    Number.isInteger(item.record_id) && isNullableNumber(item.relative_velocity) &&
    isNullableNumber(item.miss_distance) && (item.hazardous_label === null || item.hazardous_label === 0 || item.hazardous_label === 1));
  return observationsValid && (value.orbital === null || isOrbital(value.orbital)) &&
    value.units.relative_velocity === 'km/h' && value.units.miss_distance === 'km' &&
    value.units.semi_major_axis === 'AU' && value.units.perihelion_distance === 'AU' && value.units.orbital_period === 'days';
}

function isAsteroidOrbit(value: unknown): value is BackendAsteroidOrbitResponse {
  return record(value) && value.status === 'ok' && Number.isInteger(value.asteroid_id) &&
    isOrbital(value.orbital) && isString(value.disclaimer) && record(value.units) &&
    value.units.moid === 'AU' && value.units.semi_major_axis === 'AU' && value.units.perihelion_distance === 'AU' &&
    value.units.orbital_period === 'days' && value.units.inclination === 'degrees';
}

function isClassification(value: unknown): value is ClassificationResponse {
  return record(value) && value.status === 'ok' && Number.isInteger(value.asteroid_id) &&
    (value.name === null || isString(value.name)) && Number.isInteger(value.n_observations) &&
    (value.dataset_label === null || value.dataset_label === 0 || value.dataset_label === 1) &&
    isNullableString(value.orbit_epoch) && isNullableString(value.orbit_source) && isNullableString(value.orbit_retrieved_at) &&
    (value.predicted_class === 'Hazardous' || value.predicted_class === 'Non-Hazardous') &&
    isString(value.model_name) && isString(value.model_version) && value.model_id === SERVED_MODEL_ID &&
    value.feature_configuration === 'E_no_diameter' && isString(value.target_definition) &&
    ['raw_score','calibrated_probability','classification_threshold','predictive_entropy_nats','ensemble_disagreement_std','computation_ms'].every((key) => isNumber(value[key])) &&
    isString(value.threshold_policy) && value.ensemble_members === 12 && Array.isArray(value.feature_names) &&
    value.feature_names.every(isString) && value.velocity_unit_expected_by_model === 'km/h' && isString(value.disclaimer);
}

function isShap(value: unknown): value is ShapResponse {
  return record(value) && value.status === 'ok' && Number.isInteger(value.asteroid_id) &&
    (value.name === null || isString(value.name)) && Number.isInteger(value.n_observations) &&
    (value.dataset_label === null || value.dataset_label === 0 || value.dataset_label === 1) &&
    isNullableString(value.orbit_epoch) && isNullableString(value.orbit_source) && isNullableString(value.orbit_retrieved_at) &&
    value.model_id === `${SERVED_MODEL_ID}:member_00` && value.feature_configuration === 'E_no_diameter' &&
    value.explainer_method === 'TreeSHAP' && isString(value.output_scale) &&
    ['base_value','final_output_raw_margin','shap_additivity_abs_error'].every((key) => isNumber(value[key])) &&
    Array.isArray(value.contributions) && value.contributions.every((item: unknown) => record(item) &&
      isString(item.feature) && isNumber(item.feature_value) && isNumber(item.shap_value) &&
      (item.direction === 'increases' || item.direction === 'decreases')) && isString(value.interpretation_caution);
}

function positiveInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError(`${label} must be a positive safe integer.`);
}

export async function getHealth(): Promise<ApiHealthResponse> {
  const payload = await requestJson('/health');
  if (!isHealth(payload)) return invalidResponse('/health');
  return payload;
}

export async function getDatasetStats(): Promise<DatasetStatsResponse> {
  const payload = await requestJson('/api/v1/dataset/stats');
  if (!isDatasetStats(payload)) return invalidResponse('/api/v1/dataset/stats');
  return payload;
}

export async function getActiveModel(): Promise<ActiveModelResponse> {
  const payload = await requestJson('/api/v1/models/active');
  if (!isActiveModel(payload)) return invalidResponse('/api/v1/models/active');
  return payload;
}

/** Load saved historical evaluation data from the configured FastAPI origin. */
export async function getMatchedCohortEvaluation<T>(): Promise<T> {
  return requestJson('/api/v1/evaluation/matched-cohort').then((payload) => payload as T);
}

export async function getAsteroidDetails(asteroidId: number): Promise<BackendAsteroidDetailsResponse> {
  positiveInteger(asteroidId, 'asteroidId');
  const path = `/api/v1/asteroids/${asteroidId}`;
  const payload = await requestJson(path);
  if (!isAsteroidDetails(payload)) return invalidResponse(path);
  return payload;
}

export async function getAsteroidOrbit(asteroidId: number): Promise<BackendAsteroidOrbitResponse> {
  positiveInteger(asteroidId, 'asteroidId');
  const path = `/api/v1/asteroids/${asteroidId}/orbit`;
  const payload = await requestJson(path);
  if (!isAsteroidOrbit(payload)) return invalidResponse(path);
  return payload;
}

export async function classifyAsteroid(request: ClassificationRequest): Promise<ClassificationResponse> {
  positiveInteger(request.asteroid_id, 'asteroid_id');
  if (request.model_id !== SERVED_MODEL_ID) {
    throw new ApiClientError({
      kind: 'http', status: 422, code: 'unsupported_model',
      detail: { status: 'unsupported_model', supported_model_id: SERVED_MODEL_ID },
      message: `Only ${SERVED_MODEL_ID} is supported for live inference.`,
    });
  }
  const payload = { asteroid_id: request.asteroid_id, model_id: SERVED_MODEL_ID };
  const response = await requestJson('/api/v1/classifications', { method: 'POST', body: payload });
  if (!isClassification(response)) return invalidResponse('/api/v1/classifications');
  return response;
}

export async function getShapExplanation(asteroidId: number, recordId: number): Promise<ShapResponse> {
  positiveInteger(asteroidId, 'asteroidId');
  positiveInteger(recordId, 'recordId');
  const path = `/api/v1/asteroids/${asteroidId}/observations/${recordId}/shap`;
  const payload = await requestJson(path, { timeoutMs: SHAP_TIMEOUT_MS });
  if (!isShap(payload)) return invalidResponse(path);
  return payload;
}

// Legacy page-facing contracts remain unchanged until a later page-integration stage.
import type {
  ClassificationInputForm,
  ClassificationPayload,
  ClassificationResult,
  FeatureConfigKey,
  ExternalOrbitalElements,
  RawNeoObservation,
  ShapExplanationResult,
} from '../types/astrion';

function toNullableNumber(val: string): number | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function buildClassificationPayload(form: ClassificationInputForm, featureConfig: FeatureConfigKey,
  selectedObservation: RawNeoObservation | null): ClassificationPayload {
  const features: ClassificationPayload['features'] = {
    est_diameter_min_km: toNullableNumber(form.estDiameterMin),
    est_diameter_max_km: toNullableNumber(form.estDiameterMax),
    relative_velocity_km_h: toNullableNumber(form.relativeVelocity),
    miss_distance_km: toNullableNumber(form.missDistance),
  };
  if (featureConfig === 'C') {
    features.absolute_magnitude_h = toNullableNumber(form.absoluteMagnitude);
    features.moid_au = toNullableNumber(form.moid);
    return { mode: 'definition_inclusive', featureConfig: 'C', sourceObservationRow: selectedObservation?.sourceRowIndex ?? null,
      asteroidId: selectedObservation?.id ?? null, features, excludedFeatures: [] };
  }
  return { mode: 'leakage_controlled', featureConfig, sourceObservationRow: selectedObservation?.sourceRowIndex ?? null,
    asteroidId: selectedObservation?.id ?? null, features,
    excludedFeatures: featureConfig === 'D' || featureConfig === 'E' ? ['absolute_magnitude (H)', 'MOID'] : [] };
}

export async function requestHazardClassification(_payload: ClassificationPayload): Promise<{
  available: false; reason: string; result: ClassificationResult | null;
}> {
  return { available: false,
    reason: 'Live classification is provided by classifyAsteroid after a backend catalogue asteroid is selected.',
    result: null };
}

export async function fetchLocalShapExplanation(_asteroidId: string, _sourceRowIndex: number): Promise<ShapExplanationResult | null> {
  return null;
}

export async function fetchExternalOrbitalElements(_asteroidId: string): Promise<ExternalOrbitalElements | null> {
  return null;
}
