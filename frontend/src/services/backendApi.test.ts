import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  BACKEND_CONFIG,
  SERVED_MODEL_ID,
  classifyAsteroid,
  getActiveModel,
  getAsteroidDetails,
  getAsteroidOrbit,
  getDatasetStats,
  getHealth,
  getShapExplanation,
} from './backendApi';

const disclaimer = 'Research output for dataset-defined hazardous label; not impact probability.';
const orbital = {
  moid: 0.04, eccentricity: 0.22, inclination: 10.83, semi_major_axis: 1.458,
  perihelion_distance: 1.134, orbital_period: 643.2, orbit_epoch: '2026-01-01',
  source: 'NASA/JPL SBDB', retrieved_at: '2026-01-02T00:00:00Z',
};
const observation = { record_id: 781, relative_velocity: 26750.05, miss_distance: 12289566.4, hazardous_label: 1 };
const classification = {
  status: 'ok', asteroid_id: 2138175, name: 'Test NEO', n_observations: 3, dataset_label: 1,
  orbit_epoch: '2026-01-01', orbit_source: 'NASA/JPL SBDB', orbit_retrieved_at: '2026-01-02T00:00:00Z',
  predicted_class: 'Non-Hazardous', model_name: 'XGBoost bootstrap ensemble', model_version: '12-member group-bootstrap v1',
  model_id: SERVED_MODEL_ID, feature_configuration: 'E_no_diameter', target_definition: 'CSV hazardous label',
  raw_score: 0.78, calibrated_probability: 0.41, classification_threshold: 0.5, threshold_policy: 'fixed',
  predictive_entropy_nats: 0.68, ensemble_disagreement_std: 0.26, ensemble_members: 12,
  feature_names: ['relative_velocity'], velocity_unit_expected_by_model: 'km/h', computation_ms: 12, disclaimer,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function setFetch(response: Response): ReturnType<typeof vi.fn> {
  const mock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', mock);
  return mock;
}

function backendError(status: number, detail: unknown): Response {
  return jsonResponse({ detail }, status);
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('typed backend API client', () => {
  it('gets a validated health response', async () => {
    setFetch(jsonResponse({ status: 'ok', service: 'ASTRION Research API', model_id: SERVED_MODEL_ID,
      model_loaded: true, calibrator_loaded: true, database_available: true }));
    expect((await getHealth()).model_loaded).toBe(true);
  });

  it('gets dataset statistics', async () => {
    setFetch(jsonResponse({ status: 'ok', stats: { n_observations: 90836, n_asteroids: 27423,
      n_hazardous_asteroids: 2173, n_orbital_records: 5521, n_close_approach_records: 0 }, disclaimer }));
    expect((await getDatasetStats()).stats.n_orbital_records).toBe(5521);
  });

  it('gets active serving model metadata', async () => {
    setFetch(jsonResponse({ status: 'ok', model_id: SERVED_MODEL_ID, model_name: 'XGBoost bootstrap ensemble',
      model_version: 'v1', feature_configuration: 'E_no_diameter', features: ['relative_velocity'],
      ensemble_members: 12, calibration: 'Platt scaling', test_evaluation: [], disclaimer }));
    expect((await getActiveModel()).model_id).toBe(SERVED_MODEL_ID);
  });

  it('preserves backend record IDs and nullable orbit data in asteroid details', async () => {
    setFetch(jsonResponse({ status: 'ok', asteroid_id: 2138175, name: 'Test NEO', observations: [observation],
      n_observations: 1, orbital: null,
      units: { relative_velocity: 'km/h', miss_distance: 'km', semi_major_axis: 'AU', perihelion_distance: 'AU', orbital_period: 'days' }, disclaimer }));
    const result = await getAsteroidDetails(2138175);
    expect(result.observations[0].record_id).toBe(781);
    expect(result.orbital).toBeNull();
  });

  it('gets an orbital response', async () => {
    setFetch(jsonResponse({ status: 'ok', asteroid_id: 2138175, orbital,
      units: { moid: 'AU', semi_major_axis: 'AU', perihelion_distance: 'AU', orbital_period: 'days', inclination: 'degrees' }, disclaimer }));
    expect((await getAsteroidOrbit(2138175)).orbital.semi_major_axis).toBe(1.458);
  });

  it('posts only asteroid_id and the supported model_id, preserving label and prediction separately', async () => {
    const mock = setFetch(jsonResponse(classification));
    const result = await classifyAsteroid({ asteroid_id: 2138175, model_id: SERVED_MODEL_ID });
    expect(JSON.parse(mock.mock.calls[0][1].body as string)).toEqual({ asteroid_id: 2138175, model_id: SERVED_MODEL_ID });
    expect(result.dataset_label).toBe(1);
    expect(result.predicted_class).toBe('Non-Hazardous');
    expect(result.raw_score).not.toBe(result.calibrated_probability);
  });

  it('constructs SHAP URL from a backend recordId', async () => {
    const mock = setFetch(jsonResponse({ status: 'ok', asteroid_id: 2138175, name: 'Test NEO', n_observations: 1,
      dataset_label: 1, orbit_epoch: null, orbit_source: null, orbit_retrieved_at: null,
      model_id: `${SERVED_MODEL_ID}:member_00`, feature_configuration: 'E_no_diameter', explainer_method: 'TreeSHAP',
      output_scale: 'raw margin / log-odds', base_value: 0.1, final_output_raw_margin: 0.3,
      shap_additivity_abs_error: 0.00001, contributions: [{ feature: 'relative_velocity', feature_value: 10,
        shap_value: 0.2, direction: 'increases' }], interpretation_caution: 'Single member.' }));
    const result = await getShapExplanation(2138175, 781);
    expect(mock.mock.calls[0][0]).toBe(`${BACKEND_CONFIG.apiBaseUrl}/api/v1/asteroids/2138175/observations/781/shap`);
    expect(result.contributions[0].feature).toBe('relative_velocity');
  });

  it.each([
    [422, { status: 'unsupported_model', supported_model_id: SERVED_MODEL_ID }, 'unsupported_model'],
    [422, { status: 'missing_features', message: 'No orbital record.', missing_features: ['eccentricity'] }, 'missing_features'],
    [404, { status: 'not_found', message: 'Asteroid is not in catalogue.' }, 'not_found'],
  ])('parses FastAPI %s structured error', async (status, detail, code) => {
    setFetch(backendError(status, detail));
    const call = status === 404 ? getAsteroidDetails(999999999) : classifyAsteroid({ asteroid_id: 2138175, model_id: SERVED_MODEL_ID });
    await expect(call).rejects.toMatchObject({ kind: 'http', status, code });
  });

  it('rejects unsupported model IDs locally without a request', async () => {
    const mock = setFetch(jsonResponse(classification));
    await expect(classifyAsteroid({ asteroid_id: 1, model_id: 'A' as typeof SERVED_MODEL_ID }))
      .rejects.toMatchObject({ kind: 'http', status: 422, code: 'unsupported_model' });
    expect(mock).not.toHaveBeenCalled();
  });

  it('reports a backend network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(getHealth()).rejects.toBeInstanceOf(ApiClientError);
    await expect(getHealth()).rejects.toMatchObject({ kind: 'network' });
  });

  it('aborts a request at the timeout and returns a structured timeout error', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: RequestInfo | URL, init?: RequestInit) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    })));
    const pending = getHealth();
    const rejection = expect(pending).rejects.toMatchObject({ kind: 'timeout' });
    await vi.advanceTimersByTimeAsync(10_000);
    await rejection;
  });

  it('reports invalid JSON responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not-json', { status: 200 })));
    await expect(getHealth()).rejects.toMatchObject({ kind: 'invalid_json', status: 200 });
  });

  it('rejects structurally invalid successful responses', async () => {
    setFetch(jsonResponse({ status: 'ok', model_id: 'Config_A' }));
    await expect(getHealth()).rejects.toMatchObject({ kind: 'invalid_response' });
  });
});
