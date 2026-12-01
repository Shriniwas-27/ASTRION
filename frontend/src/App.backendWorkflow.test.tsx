// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { ApiClientError, SERVED_MODEL_ID } from './services/backendApi';

const api = vi.hoisted(() => ({
  getHealth: vi.fn(),
  getDatasetStats: vi.fn(),
  getActiveModel: vi.fn(),
  getAsteroidDetails: vi.fn(),
  getAsteroidOrbit: vi.fn(),
  classifyAsteroid: vi.fn(),
  getShapExplanation: vi.fn(),
}));

vi.mock('./services/backendApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./services/backendApi')>()),
  getHealth: api.getHealth,
  getDatasetStats: api.getDatasetStats,
  getActiveModel: api.getActiveModel,
  getAsteroidDetails: api.getAsteroidDetails,
  getAsteroidOrbit: api.getAsteroidOrbit,
  classifyAsteroid: api.classifyAsteroid,
  getShapExplanation: api.getShapExplanation,
}));

vi.mock('./services/datasetService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./services/datasetService')>()),
  tryLoadStaticDatasetCsv: vi.fn().mockResolvedValue(null),
}));

const details = {
  status: 'ok' as const,
  asteroid_id: 2138175,
  name: 'Backend Eros',
  observations: [{ record_id: 781, relative_velocity: 26750, miss_distance: 1200, hazardous_label: 1 }],
  n_observations: 1,
  orbital: null,
  units: { relative_velocity: 'km/h' as const, miss_distance: 'km' as const, semi_major_axis: 'AU' as const, perihelion_distance: 'AU' as const, orbital_period: 'days' as const },
  disclaimer: 'Dataset record.',
};

const detailsWithTwoRecords = {
  ...details,
  observations: [
    details.observations[0],
    { record_id: 782, relative_velocity: 27000, miss_distance: 1500, hazardous_label: 0 },
  ],
  n_observations: 2,
};

const detailsForSecondAsteroid = {
  ...details,
  asteroid_id: 42,
  name: 'Second Backend NEO',
  observations: [{ record_id: 900, relative_velocity: 1000, miss_distance: 5000, hazardous_label: 0 }],
};

const orbit = {
  status: 'ok' as const,
  asteroid_id: 2138175,
  orbital: { moid: 0.04, eccentricity: 0.22, inclination: 10.8, semi_major_axis: 1.45, perihelion_distance: 1.13, orbital_period: 643, orbit_epoch: '2026-01-01', source: 'test fixture', retrieved_at: '2026-01-01T00:00:00Z' },
  units: { moid: 'AU' as const, semi_major_axis: 'AU' as const, perihelion_distance: 'AU' as const, orbital_period: 'days' as const, inclination: 'degrees' as const },
  disclaimer: 'Catalogue data.',
};

const statsResponse = { status: 'ok' as const, stats: { n_observations: 901, n_asteroids: 420, n_hazardous_asteroids: 35, n_orbital_records: 300, n_close_approach_records: 850 }, disclaimer: 'Catalogue counts.' };
const activeModelResponse = { status: 'ok' as const, model_id: SERVED_MODEL_ID, model_name: 'XGBoost asteroid-cluster bootstrap ensemble', model_version: '12-member group-bootstrap v1', feature_configuration: 'E_no_diameter' as const, features: ['relative_velocity', 'miss_distance', 'eccentricity', 'inclination', 'semi_major_axis', 'perihelion_distance', 'orbital_period', 'velocity_distance'], ensemble_members: 12 as const, calibration: 'Platt scaling; calibrator fitted on asteroid-group holdout partition', test_evaluation: [] as unknown[], disclaimer: 'Dataset-label predictions are not impact probabilities.' };

const classification = {
  status: 'ok' as const, asteroid_id: 2138175, name: 'Backend Eros', n_observations: 1,
  dataset_label: 1, orbit_epoch: '2026-01-01', orbit_source: 'test fixture', orbit_retrieved_at: '2026-01-01T00:00:00Z',
  predicted_class: 'Non-Hazardous' as const, model_name: 'XGBoost bootstrap ensemble', model_version: '12-member v1',
  model_id: SERVED_MODEL_ID, feature_configuration: 'E_no_diameter' as const, target_definition: 'dataset label',
  raw_score: 0.78, calibrated_probability: 0.4166, classification_threshold: 0.5, threshold_policy: 'fixed',
  predictive_entropy_nats: 0.68, ensemble_disagreement_std: 0.26, ensemble_members: 12 as const,
  feature_names: ['relative_velocity', 'eccentricity'], velocity_unit_expected_by_model: 'km/h' as const,
  computation_ms: 12, disclaimer: 'Dataset-label estimate; not actual impact probability.',
};

const shapResponse = {
  status: 'ok' as const, asteroid_id: 2138175, name: 'Backend Eros', n_observations: 2,
  dataset_label: 1, orbit_epoch: '2026-01-01', orbit_source: 'test fixture', orbit_retrieved_at: '2026-01-01T00:00:00Z',
  model_id: `${SERVED_MODEL_ID}:member_00` as const, feature_configuration: 'E_no_diameter' as const,
  explainer_method: 'TreeSHAP' as const, output_scale: 'raw margin / log-odds for ensemble member 00; not the calibrated ensemble probability',
  base_value: 0.125, final_output_raw_margin: 0.875, shap_additivity_abs_error: 0.000001,
  contributions: [
    { feature: 'relative_velocity', feature_value: 26750, shap_value: 0.3, direction: 'increases' as const },
    { feature: 'miss_distance', feature_value: 1200, shap_value: -0.2, direction: 'decreases' as const },
    { feature: 'eccentricity', feature_value: 0.22, shap_value: 0.1, direction: 'increases' as const },
    { feature: 'inclination', feature_value: 10.8, shap_value: -0.08, direction: 'decreases' as const },
    { feature: 'semi_major_axis', feature_value: 1.45, shap_value: 0.06, direction: 'increases' as const },
    { feature: 'perihelion_distance', feature_value: 1.13, shap_value: -0.04, direction: 'decreases' as const },
    { feature: 'orbital_period', feature_value: 643, shap_value: 0.03, direction: 'increases' as const },
    { feature: 'velocity_distance', feature_value: 32100, shap_value: -0.01, direction: 'decreases' as const },
  ],
  interpretation_caution: 'One bootstrap ensemble member only; no physical causality.',
};

const localCsv = [
  'id,name,est_diameter_min,est_diameter_max,relative_velocity,miss_distance,orbiting_body,sentry_object,absolute_magnitude,hazardous',
  '2000433,Local Eros,1.1,2.2,26750,1200,Earth,False,10.3,False',
  '2000433,Local Eros,1.1,2.2,26800,1250,Earth,False,10.3,False',
].join('\n');

async function openSearch(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
  await screen.findByRole('heading', { name: 'Asteroid Search' });
}

async function lookupBackend(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Backend asteroid catalogue ID'), '2138175');
  await user.click(screen.getByRole('button', { name: 'Look up catalogue ID' }));
  await screen.findByText('Backend Eros');
}

async function selectBackend(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Select for classification' }));
  await screen.findByRole('heading', { name: 'Hazard Classification' });
}

async function openExplainability(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /5\. Explainable AI/ }));
  await screen.findByRole('heading', { name: 'Explainable AI (SHAP)' });
}

async function selectBackendObservation(user: ReturnType<typeof userEvent.setup>, recordId = '781') {
  await user.selectOptions(screen.getByLabelText('Backend SQLite observation record'), recordId);
}

describe('ASTRION backend catalogue and classification workflow', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/?view=dashboard#search');
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: vi.fn().mockReturnValue({ matches: true }) });
    api.getHealth.mockResolvedValue({ status: 'ok', service: 'ASTRION', model_id: SERVED_MODEL_ID, model_loaded: true, calibrator_loaded: true, database_available: true });
    api.getDatasetStats.mockResolvedValue(statsResponse);
    api.getActiveModel.mockResolvedValue(activeModelResponse);
    api.getAsteroidDetails.mockResolvedValue(details);
    api.getAsteroidOrbit.mockResolvedValue(orbit);
    api.classifyAsteroid.mockResolvedValue(classification);
    api.getShapExplanation.mockResolvedValue(shapResponse);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('looks up an asteroid through the form and selects it through the visible control', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    expect(await screen.findByText(/observation\(s\)/)).toBeTruthy();
    expect(screen.getByText(/record_id 781/)).toBeTruthy();
    await selectBackend(user);
    expect(screen.getByText('Asteroid ID 2138175')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    expect(await screen.findByRole('button', { name: 'Selected for classification' })).toBeTruthy();
  });

  it('keeps an uploaded and selected CSV observation independent from backend selection and record_id', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    fireEvent.change(fileInput!, { target: { files: [new File([localCsv], 'local-test.csv', { type: 'text/csv' })] } });
    await user.click(await screen.findByRole('button', { name: 'Select observation (2)' }));
    const rowActions = await screen.findAllByRole('button', { name: 'Select row' });
    await user.click(rowActions[1]);
    expect((await screen.findAllByText('CSV Row #2')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    await lookupBackend(user);
    expect(screen.getByText(/record_id 781/)).toBeTruthy();
    expect(screen.getByText(/CSV Row #2/)).toBeTruthy();
    await selectBackend(user);
    expect(screen.getByText('Asteroid ID 2138175')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /3\. Astrometric Target/ }));
    expect((await screen.findAllByText(/CSV Row #2/)).length).toBeGreaterThan(0);
    expect(document.body.textContent).toContain('Backend Eros');
    expect(document.body.textContent).toContain('2138175');
  });

  it('requires backend selection, then submits only ID and supported model and renders dataset-label output', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await user.click(screen.getByRole('button', { name: /4\. Hazard Classifier/ }));
    const classify = screen.getByRole('button', { name: /Run E_no_diameter ensemble classification/ });
    expect((classify as HTMLButtonElement).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /Run E_no_diameter ensemble classification/ }));
    expect(await screen.findByText('Prediction and stored label disagree for this asteroid.')).toBeTruthy();
    expect(screen.getByText('Hazardous (1)')).toBeTruthy();
    expect(screen.getByText('41.66%')).toBeTruthy();
    expect(screen.getByText(/12-member v1/)).toBeTruthy();
    expect(api.classifyAsteroid).toHaveBeenCalledTimes(1);
    expect(api.classifyAsteroid).toHaveBeenCalledWith({ asteroid_id: 2138175, model_id: 'E_no_diameter_xgb_bootstrap12' });
    expect(Object.keys(api.classifyAsteroid.mock.calls[0][0])).toEqual(['asteroid_id', 'model_id']);
  });

  it('prevents a second classification request while the first is pending', async () => {
    let resolveClassification!: (value: typeof classification) => void;
    api.classifyAsteroid.mockImplementation(() => new Promise((resolve) => { resolveClassification = resolve; }));
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    const button = screen.getByRole('button', { name: /Run E_no_diameter ensemble classification/ });
    await user.click(button);
    expect(await screen.findByText(/constructing features and evaluating all 12 ensemble members/)).toBeTruthy();
    expect((button as HTMLButtonElement).disabled).toBe(true);
    await user.click(button);
    expect(api.classifyAsteroid).toHaveBeenCalledTimes(1);
    resolveClassification(classification);
    expect(await screen.findByText('Prediction and stored label disagree for this asteroid.')).toBeTruthy();
  });

  it('shows an unknown asteroid response and backend-unavailable status from actual lookup controls', async () => {
    api.getAsteroidDetails.mockRejectedValueOnce(new ApiClientError({ kind: 'http', status: 404, code: 'not_found', message: 'Asteroid is not in catalogue.' }));
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await user.type(screen.getByLabelText('Backend asteroid catalogue ID'), '999999999');
    await user.click(screen.getByRole('button', { name: 'Look up catalogue ID' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Asteroid is not in catalogue.');

    cleanup();
    window.history.replaceState({}, '', '/?view=dashboard#search');
    api.getHealth.mockRejectedValueOnce(new Error('offline'));
    render(<App />);
    expect(await screen.findByText('Backend unavailable · local CSV remains usable')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Look up catalogue ID' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows missing orbital-feature and classification failure responses without a false result', async () => {
    api.getAsteroidOrbit.mockRejectedValueOnce(new ApiClientError({ kind: 'http', status: 404, code: 'not_found', message: 'Orbital record unavailable.' }));
    api.classifyAsteroid.mockRejectedValueOnce(new ApiClientError({ kind: 'http', status: 422, code: 'missing_features', message: 'Missing required orbital features: eccentricity.' }));
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    expect(await screen.findByText(/Unavailable · no orbital record stored/)).toBeTruthy();
    await selectBackend(user);
    expect(await screen.findByText(/Orbital data unavailable/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Run E_no_diameter ensemble classification/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('Missing required orbital features: eccentricity.');
    expect(screen.queryByText('Prediction and stored label disagree for this asteroid.')).toBeNull();

    api.classifyAsteroid.mockRejectedValueOnce(new Error('Classification service unavailable.'));
    await user.click(screen.getByRole('button', { name: /Run E_no_diameter ensemble classification/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('Classification service unavailable.');
    expect(screen.queryByText('Prediction and stored label disagree for this asteroid.')).toBeNull();
  });

  it('requires backend selection and an explicit SQLite record before requesting SHAP', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openExplainability(user);
    expect(screen.getByText('Select a backend catalogue asteroid first.')).toBeTruthy();
    expect(api.getShapExplanation).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /Open Asteroid Search/ }));
    await lookupBackend(user);
    await selectBackend(user);
    await openExplainability(user);
    expect(screen.getByText(/Observations are available. Choose a SQLite record/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Request SHAP explanation' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('option', { name: /record_id 781/ })).toBeTruthy();
  });

  it('requests SHAP with the selected asteroid and SQLite record_id, then renders all eight API contributions', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await openExplainability(user);
    await selectBackendObservation(user, '781');
    await user.click(screen.getByRole('button', { name: 'Request SHAP explanation' }));

    expect(await screen.findByText('Backend SHAP explanation')).toBeTruthy();
    expect(api.getShapExplanation).toHaveBeenCalledWith(2138175, 781);
    expect(api.getShapExplanation).toHaveBeenCalledTimes(1);
    expect(screen.getAllByTestId('shap-contribution')).toHaveLength(8);
    expect(screen.getByText('Base value')).toBeTruthy();
    expect(screen.getByText('0.12500000')).toBeTruthy();
    expect(screen.getByText('Final raw margin')).toBeTruthy();
    expect(screen.getByText('0.87500000')).toBeTruthy();
    expect(screen.getByText('SHAP additivity absolute error')).toBeTruthy();
    expect(screen.getByText('1.0000e-6')).toBeTruthy();
    expect(screen.getByText(/raw margin\/log-odds scale/)).toBeTruthy();
    expect(screen.getByText('Hazardous (stored dataset label)')).toBeTruthy();
    expect(screen.getAllByText(/26,750 km\/h/).length).toBeGreaterThan(0);
    const untypedFeature = screen.getAllByTestId('shap-contribution').find((row) => row.textContent?.includes('velocity_distance'));
    expect(untypedFeature?.textContent).toContain('32,100');
    expect(untypedFeature?.textContent).not.toMatch(/32,100\s+(km|AU|days|degrees)/);
    expect(screen.queryByText(/not actual impact probability/i)).toBeNull();
    expect(screen.getByText(/does not explain the calibrated 12-member ensemble probability and does not establish physical causality/i)).toBeTruthy();
  });

  it('shows the no-observations state for a selected asteroid with an empty backend record list', async () => {
    api.getAsteroidDetails.mockResolvedValueOnce({ ...details, observations: [], n_observations: 0 });
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await openExplainability(user);
    expect(screen.getByText(/No backend SQLite observation records are available/)).toBeTruthy();
    expect(api.getShapExplanation).not.toHaveBeenCalled();
  });

  it('never substitutes a local CSV sourceRowIndex for the selected SQLite record_id', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    fireEvent.change(fileInput!, { target: { files: [new File([localCsv], 'local-test.csv', { type: 'text/csv' })] } });
    await user.click(await screen.findByRole('button', { name: 'Select observation (2)' }));
    const rowActions = await screen.findAllByRole('button', { name: 'Select row' });
    await user.click(rowActions[1]);
    expect((await screen.findAllByText('CSV Row #2')).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    await lookupBackend(user);
    await selectBackend(user);
    await openExplainability(user);
    await selectBackendObservation(user, '781');
    await user.click(screen.getByRole('button', { name: 'Request SHAP explanation' }));
    expect(await screen.findByText('Backend SHAP explanation')).toBeTruthy();
    expect(api.getShapExplanation).toHaveBeenCalledWith(2138175, 781);
    expect(api.getShapExplanation).not.toHaveBeenCalledWith(2138175, 2);
    await user.click(screen.getByRole('button', { name: /3\. Astrometric Target/ }));
    expect((await screen.findAllByText(/CSV Row #2/)).length).toBeGreaterThan(0);
  });

  it('clears old SHAP output on observation change and ignores a late response from the previous record', async () => {
    api.getAsteroidDetails.mockResolvedValueOnce(detailsWithTwoRecords);
    let resolveOld!: (value: typeof shapResponse) => void;
    let resolveNew!: (value: typeof shapResponse) => void;
    api.getShapExplanation
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveNew = resolve; }));
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await openExplainability(user);
    await selectBackendObservation(user, '781');
    await user.click(screen.getByRole('button', { name: 'Request SHAP explanation' }));
    expect(await screen.findByText(/Requesting TreeSHAP explanation/)).toBeTruthy();

    await selectBackendObservation(user, '782');
    expect(screen.queryByText('Backend SHAP explanation')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Request SHAP explanation' }));
    await waitFor(() => expect(api.getShapExplanation).toHaveBeenCalledTimes(2));
    expect(api.getShapExplanation).toHaveBeenNthCalledWith(1, 2138175, 781);
    expect(api.getShapExplanation).toHaveBeenNthCalledWith(2, 2138175, 782);

    resolveNew({ ...shapResponse, base_value: 0.25 });
    expect(await screen.findByText('0.25000000')).toBeTruthy();
    resolveOld({ ...shapResponse, base_value: 0.75 });
    await waitFor(() => expect(screen.getByText('0.25000000')).toBeTruthy());
    expect(screen.queryByText('0.75000000')).toBeNull();
  });

  it('clears an in-flight explanation when the backend asteroid changes', async () => {
    api.getAsteroidDetails.mockResolvedValueOnce(details).mockResolvedValueOnce(detailsForSecondAsteroid);
    let resolveOld!: (value: typeof shapResponse) => void;
    api.getShapExplanation.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }));
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await openExplainability(user);
    await selectBackendObservation(user);
    await user.click(screen.getByRole('button', { name: 'Request SHAP explanation' }));
    expect(await screen.findByText(/Requesting TreeSHAP explanation/)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    await user.clear(screen.getByLabelText('Backend asteroid catalogue ID'));
    await user.type(screen.getByLabelText('Backend asteroid catalogue ID'), '42');
    await user.click(screen.getByRole('button', { name: 'Look up catalogue ID' }));
    expect(await screen.findByText('Second Backend NEO')).toBeTruthy();
    await selectBackend(user);
    await openExplainability(user);
    resolveOld(shapResponse);
    expect(await screen.findByText(/Choose an observation record/)).toBeTruthy();
    expect(screen.queryByText('Backend SHAP explanation')).toBeNull();
  });

  it('shows backend unavailable, HTTP record errors and timeout errors without stale results', async () => {
    api.getHealth.mockRejectedValueOnce(new Error('offline'));
    const user = userEvent.setup();
    render(<App />);
    await openExplainability(user);
    expect(await screen.findByText(/Backend unavailable\. SHAP requests require the local API/)).toBeTruthy();

    cleanup();
    window.history.replaceState({}, '', '/?view=dashboard#search');
    api.getHealth.mockResolvedValue({ status: 'ok', service: 'ASTRION', model_id: SERVED_MODEL_ID, model_loaded: true, calibrator_loaded: true, database_available: true });
    api.getShapExplanation.mockRejectedValueOnce(new ApiClientError({ kind: 'http', status: 404, code: 'not_found', message: 'The requested SQLite record was not found.' }));
    const retryUser = userEvent.setup();
    render(<App />);
    await openSearch(retryUser);
    await lookupBackend(retryUser);
    await selectBackend(retryUser);
    await openExplainability(retryUser);
    await selectBackendObservation(retryUser);
    await retryUser.click(screen.getByRole('button', { name: 'Request SHAP explanation' }));
    expect((await screen.findByRole('alert')).textContent).toContain('The requested SQLite record was not found.');
    expect(screen.queryByText('Backend SHAP explanation')).toBeNull();

    api.getShapExplanation.mockRejectedValueOnce(new ApiClientError({ kind: 'timeout', status: null, message: 'Request timed out after 45 seconds.' }));
    await retryUser.click(screen.getByRole('button', { name: 'Request SHAP explanation' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Request timed out after 45 seconds.');
    expect(screen.queryByText('Backend SHAP explanation')).toBeNull();
  });

  it('shows selected backend observations and actual orbital provenance in Asteroid Information', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /3\. Astrometric Target/ }));
    expect(await screen.findByText('Backend Catalogue Record')).toBeTruthy();
    expect(screen.getByText('781')).toBeTruthy();
    expect(screen.getByText('Hazardous label (1)')).toBeTruthy();
    expect(screen.getByText('26,750')).toBeTruthy();
    expect(screen.getByText('1,200')).toBeTruthy();
    expect(screen.getByText('0.04 AU')).toBeTruthy();
    expect(screen.getByText('0.22')).toBeTruthy();
    expect(screen.getByText('10.8 degrees')).toBeTruthy();
    expect(screen.getByText('1.45 AU')).toBeTruthy();
    expect(screen.getByText('1.13 AU')).toBeTruthy();
    expect(screen.getByText('643 days')).toBeTruthy();
    expect(screen.getByText('2026-01-01')).toBeTruthy();
    expect(screen.getByText('test fixture')).toBeTruthy();
    expect(screen.getByText('2026-01-01T00:00:00Z')).toBeTruthy();
    expect(screen.getByText('Dataset record.')).toBeTruthy();
    expect(screen.getByText(/not local CSV sourceRowIndex values/)).toBeTruthy();
  });

  it('renders only backend parameters on Orbital Telemetry and makes no trajectory claim', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /7\. Orbital Telemetry/ }));
    expect(await screen.findByText('Stored backend orbital parameters')).toBeTruthy();
    expect(screen.getByText('MOID')).toBeTruthy();
    expect(screen.getByText('0.04 AU')).toBeTruthy();
    expect(screen.getByText('0.22')).toBeTruthy();
    expect(screen.getByText('10.8 degrees')).toBeTruthy();
    expect(screen.getByText('1.45 AU')).toBeTruthy();
    expect(screen.getByText('1.13 AU')).toBeTruthy();
    expect(screen.getByText('643 days')).toBeTruthy();
    expect(screen.getByText('2026-01-01T00:00:00Z')).toBeTruthy();
    expect(screen.getByText(/does not calculate or display an asteroid orbit, Earth orbit, encounter path/)).toBeTruthy();
    expect(screen.queryByText(/Heliocentric Trajectory Status/)).toBeNull();
  });

  it('shows the no-selection and pending-orbit states before rendering returned parameters', async () => {
    let resolveOrbit!: (value: typeof orbit) => void;
    api.getAsteroidOrbit.mockImplementationOnce(() => new Promise((resolve) => { resolveOrbit = resolve; }));
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /7\. Orbital Telemetry/ }));
    expect(screen.getAllByText(/No backend asteroid selected/).length).toBeGreaterThan(0);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /7\. Orbital Telemetry/ }));
    expect(await screen.findByText('Loading stored orbital data…')).toBeTruthy();
    resolveOrbit(orbit);
    expect(await screen.findByText('0.04 AU')).toBeTruthy();
  });

  it('shows unavailable, partial, and failed orbital states without filling missing values', async () => {
    api.getAsteroidDetails.mockResolvedValueOnce({ ...details, orbital: null });
    api.getAsteroidOrbit.mockRejectedValueOnce(new ApiClientError({ kind: 'http', status: 404, code: 'not_found', message: 'No verified orbital record is stored for this asteroid.' }));
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /7\. Orbital Telemetry/ }));
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByText('No verified orbital record is stored for this asteroid.')).toBeTruthy();
    expect(screen.queryByText('0 AU')).toBeNull();

    cleanup();
    window.history.replaceState({}, '', '/?view=dashboard#search');
    const partialOrbit = { ...orbit, orbital: { ...orbit.orbital, moid: null, eccentricity: null, inclination: null, semi_major_axis: null, perihelion_distance: null, orbital_period: null, orbit_epoch: null, source: null, retrieved_at: null } };
    api.getAsteroidDetails.mockResolvedValue({ ...details, orbital: partialOrbit.orbital });
    api.getAsteroidOrbit.mockResolvedValueOnce(partialOrbit);
    const partialUser = userEvent.setup();
    render(<App />);
    await openSearch(partialUser);
    await lookupBackend(partialUser);
    await selectBackend(partialUser);
    await partialUser.click(screen.getByRole('button', { name: /7\. Orbital Telemetry/ }));
    expect(await screen.findByText('Stored backend orbital parameters')).toBeTruthy();
    expect(screen.getAllByText('Not available').length).toBeGreaterThanOrEqual(6);
    expect(screen.queryByText(/0\.000000/)).toBeNull();
  });

  it('ignores a late orbital response after a newer backend asteroid lookup', async () => {
    let resolveFirstOrbit!: (value: typeof orbit) => void;
    api.getAsteroidDetails.mockImplementation(async (id: number) => id === 2138175 ? details : detailsForSecondAsteroid);
    api.getAsteroidOrbit.mockImplementationOnce(() => new Promise((resolve) => { resolveFirstOrbit = resolve; }))
      .mockResolvedValueOnce({ ...orbit, asteroid_id: 42, orbital: { ...orbit.orbital, moid: 0.9, source: 'second asteroid source' } });
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    await user.clear(screen.getByLabelText('Backend asteroid catalogue ID'));
    await user.type(screen.getByLabelText('Backend asteroid catalogue ID'), '42');
    await user.click(screen.getByRole('button', { name: 'Look up catalogue ID' }));
    expect(await screen.findByText('Second Backend NEO')).toBeTruthy();
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /7\. Orbital Telemetry/ }));
    expect(await screen.findByText('0.9 AU')).toBeTruthy();
    resolveFirstOrbit(orbit);
    await waitFor(() => expect(screen.getByText('0.9 AU')).toBeTruthy());
    expect(screen.queryByText('0.04 AU')).toBeNull();
    expect(screen.queryByText('test fixture')).toBeNull();
  });

  it('shows orbital request timeout and preserves a separate local CSV approach view', async () => {
    api.getAsteroidDetails.mockResolvedValueOnce({ ...details, orbital: orbit.orbital });
    api.getAsteroidOrbit.mockRejectedValueOnce(new ApiClientError({ kind: 'timeout', status: null, message: 'Request timed out.' }));
    const user = userEvent.setup();
    render(<App />);
    await openSearch(user);
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    fireEvent.change(fileInput!, { target: { files: [new File([localCsv], 'local-test.csv', { type: 'text/csv' })] } });
    await user.click(await screen.findByRole('button', { name: 'Select observation (2)' }));
    const rowActions = await screen.findAllByRole('button', { name: 'Select row' });
    await user.click(rowActions[0]);
    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /7\. Orbital Telemetry/ }));
    expect(await screen.findByText(/Orbital data unavailable: Request timed out/)).toBeTruthy();
    expect(screen.getByText(/Local CSV approach observation/)).toBeTruthy();
    expect(screen.getByText('26,750 km/h')).toBeTruthy();
    expect(screen.queryByText(/Relative velocity \(km\/s\)/)).toBeNull();
  });

  it('shows backend SQLite statistics separately from the local reference dataset summary', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/?view=dashboard#overview');
    render(<App />);
    expect(await screen.findByText('Live backend catalogue statistics')).toBeTruthy();
    expect(screen.getByText('901')).toBeTruthy();
    expect(screen.getByText('420')).toBeTruthy();
    expect(screen.getByText('35')).toBeTruthy();
    expect(screen.getByText('300')).toBeTruthy();
    expect(screen.getByText('850')).toBeTruthy();
    expect(screen.getByText(/Reference CSV audit · backend connected/)).toBeTruthy();
    expect(screen.getAllByText('90,836').length).toBeGreaterThan(0);
    expect(api.getDatasetStats).toHaveBeenCalledTimes(1);
    expect(api.getActiveModel).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
  });

  it('keeps historical overview content when backend statistics are unavailable', async () => {
    api.getDatasetStats.mockRejectedValueOnce(new Error('catalogue offline'));
    window.history.replaceState({}, '', '/?view=dashboard#overview');
    render(<App />);
    expect(await screen.findByText(/Backend catalogue statistics unavailable: catalogue offline/)).toBeTruthy();
    expect(screen.getAllByText('90,836').length).toBeGreaterThan(0);
    expect(screen.getByText(/Reference CSV audit · backend connected/)).toBeTruthy();
  });

  it('renders the active serving model and states that empty endpoint evaluation is not metrics', async () => {
    window.history.replaceState({}, '', '/?view=dashboard#performance');
    render(<App />);
    expect(await screen.findByText('Active serving model')).toBeTruthy();
    expect(screen.getAllByText(SERVED_MODEL_ID).length).toBeGreaterThan(0);
    expect(screen.getByText('XGBoost asteroid-cluster bootstrap ensemble')).toBeTruthy();
    expect(screen.getByText('12-member group-bootstrap v1')).toBeTruthy();
    expect(screen.getByText(/The active-model endpoint supplies no test evaluation metrics/)).toBeTruthy();
    expect(screen.getByText(/not selectable live inference models/)).toBeTruthy();
    expect(screen.getByText(/Historical research configurations for comparison/)).toBeTruthy();
    expect(api.getActiveModel).toHaveBeenCalledTimes(1);
  });

  it('shows active-model metadata unavailable without removing historical performance context', async () => {
    api.getActiveModel.mockRejectedValueOnce(new Error('model metadata offline'));
    window.history.replaceState({}, '', '/?view=dashboard#performance');
    render(<App />);
    expect(await screen.findByText(/Active serving-model metadata unavailable: model metadata offline/)).toBeTruthy();
    expect(screen.getByText('Feature Configurations A–E')).toBeTruthy();
    expect(document.body.textContent).toContain('Historical research comparison');
  });

  it('describes live uncertainty accurately and separates it from unavailable cohort metrics', async () => {
    window.history.replaceState({}, '', '/?view=dashboard#uncertainty');
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText(/No backend classification result is selected/)).toBeTruthy();
    expect(screen.getByText('Platt scaling; calibrator fitted on asteroid-group holdout partition')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /2\. Asteroid Search/ }));
    await lookupBackend(user);
    await selectBackend(user);
    await user.click(screen.getByRole('button', { name: /Run E_no_diameter ensemble classification/ }));
    expect(await screen.findByText('Prediction and stored label disagree for this asteroid.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /8\. Uncertainty \/ Brier/ }));
    expect(await screen.findByText('Predictive entropy')).toBeTruthy();
    expect(screen.getByText('0.68000 nats')).toBeTruthy();
    expect(document.body.textContent).toContain('binary calibrated dataset-label distribution');
    expect(screen.getByText(/not a calibrated confidence interval/)).toBeTruthy();
    expect(screen.getByText(/not actual impact or collision probability/)).toBeTruthy();
    expect(screen.getByText(/A live per-asteroid response does not supply or replace cohort evaluation metrics/)).toBeTruthy();
  });

  it('documents integrated sources and scientific limitations without claiming live NASA retrieval', async () => {
    window.history.replaceState({}, '', '/?view=dashboard#about');
    render(<App />);
    expect(await screen.findByText('Integrated SQLite catalogue and stored orbital data')).toBeTruthy();
    expect(screen.getByText(/the frontend does not make live SBDB requests/)).toBeTruthy();
    expect(screen.getByText(/No live NASA\/JPL CAD request is performed/)).toBeTruthy();
    expect(document.body.textContent).toContain('E_no_diameter_xgb_bootstrap12');
    expect(screen.getByText(/member 00 on the raw margin\/log-odds scale/)).toBeTruthy();
    expect(screen.getByText(/trajectory propagation is not implemented/)).toBeTruthy();
  });
});
