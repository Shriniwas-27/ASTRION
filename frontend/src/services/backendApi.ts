import {
  ClassificationInputForm,
  ClassificationPayload,
  ClassificationResult,
  FeatureConfigKey,
  ExternalOrbitalElements,
  RawNeoObservation,
  ShapExplanationResult,
} from '../types/astrion';

/**
 * Python Backend Integration Interface (Pending Connection).
 *
 * When the FastAPI / Python ML backend is connected, configure `VITE_ASTRION_API_BASE`
 * and implement the corresponding endpoints without changing page components.
 */
export const BACKEND_CONFIG = {
  apiBaseUrl: (import.meta.env?.VITE_ASTRION_API_BASE as string | undefined) ?? null,
  isBackendConnected: false,
  hasTrainedModels: false,
};

function toNullableNumber(val: string): number | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

/**
 * Builds the exact classification payload, strictly enforcing leakage-control rules:
 * In `leakage_controlled` mode (Config D), `absolute_magnitude_h` and `moid_au` are
 * NEVER included or silently sent in the payload.
 */
export function buildClassificationPayload(
  form: ClassificationInputForm,
  featureConfig: FeatureConfigKey,
  selectedObservation: RawNeoObservation | null
): ClassificationPayload {
  const baseFeatures: ClassificationPayload['features'] = {
    est_diameter_min_km: toNullableNumber(form.estDiameterMin),
    est_diameter_max_km: toNullableNumber(form.estDiameterMax),
    relative_velocity_km_s: toNullableNumber(form.relativeVelocity),
    miss_distance_km: toNullableNumber(form.missDistance),
  };

  // Orbital values are omitted until they come from a verified integrated source.
  if (featureConfig === 'C') {
    baseFeatures.absolute_magnitude_h = toNullableNumber(form.absoluteMagnitude);
    baseFeatures.moid_au = toNullableNumber(form.moid);
    return {
      mode: 'definition_inclusive',
      featureConfig: 'C',
      sourceObservationRow: selectedObservation?.sourceRowIndex ?? null,
      asteroidId: selectedObservation?.id ?? null,
      features: baseFeatures,
      excludedFeatures: [],
    };
  }

  // Configurations A, B, D, and E never include H or MOID.
  return {
    mode: 'leakage_controlled',
    featureConfig,
    sourceObservationRow: selectedObservation?.sourceRowIndex ?? null,
    asteroidId: selectedObservation?.id ?? null,
    features: baseFeatures,
    excludedFeatures: featureConfig === 'D' || featureConfig === 'E'
      ? ['absolute_magnitude (H)', 'MOID']
      : [],
  };
}

/**
 * Placeholder classification request handler.
 * Never fabricates predictions while no trained Python model backend is connected.
 */
export async function requestHazardClassification(
  _payload: ClassificationPayload
): Promise<{ available: false; reason: string; result: ClassificationResult | null }> {
  return {
    available: false,
    reason:
      'No trained ML backend is currently connected. Input validation and payload construction succeeded, but predictions cannot be generated until the Python model service is connected.',
    result: null,
  };
}

/**
 * Placeholder local SHAP explanation lookup.
 * Returns unavailable until an actual prediction + trained explainer exist.
 */
export async function fetchLocalShapExplanation(
  _asteroidId: string,
  _sourceRowIndex: number
): Promise<ShapExplanationResult | null> {
  return null;
}

/**
 * Placeholder external orbital elements lookup (NASA/JPL SBDB / CAD / ESA NEOCC).
 * Returns null until external integrations are connected.
 */
export async function fetchExternalOrbitalElements(
  _asteroidId: string
): Promise<ExternalOrbitalElements | null> {
  return null;
}
