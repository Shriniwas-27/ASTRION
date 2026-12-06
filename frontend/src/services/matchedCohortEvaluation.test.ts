import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  getMatchedCohortEvaluation,
  type MatchedCohortEvaluationResponse,
} from './backendApi';

const sha256 = 'a'.repeat(64);
const models = [
  ['logreg', 'Logistic Regression'],
  ['rf', 'Random Forest'],
  ['xgb', 'XGBoost'],
  ['lgbm', 'LightGBM'],
] as const;

function validPayload(): MatchedCohortEvaluationResponse {
  const sourceHashes: MatchedCohortEvaluationResponse['sourceHashes'] = [];
  const standardConfigs = ['A', 'D', 'E'] as const;
  const ablationConfigs = ['D_no_diameter', 'E_no_diameter'] as const;
  const baseRow = (config: string, model: typeof models[number][0], modelName: string) => {
    const sourceFile = `test_predictions_${config}_${model}_matched.csv`;
    sourceHashes.push({ file: sourceFile, bytes: 1024, sha256, source: `results/reports/${sourceFile}` });
    return {
      model, modelName, cohort: 'Matched-cohort research prediction results' as const,
      observations: 7265 as const, asteroids: 1103 as const, positiveObservations: 902,
      rocAuc: 0.83, averagePrecision: 0.3,
      roc: { fpr: [0, 1], tpr: [0, 1], thresholds: [null, 0.5] },
      pr: { precision: [1, 0.5, 0.3], recall: [0, 0.5, 1], thresholds: [0.5, 0.2] },
      sourceFile, sourceSha256: sha256,
    };
  };
  const results = standardConfigs.flatMap((config) => models.map(([model, modelName]) => {
    const row = baseRow(config, model, modelName);
    return {
      ...row, config, threshold: 0.45,
      thresholdSource: 'matched_cohort_all_models_asteroid_metrics.csv: threshold_from_training_oof',
      precision: 0.3155844155844156, recall: 0.8082039911308204, f1: 0.4539227895392279,
      accuracy: 0.758568479008947, balancedAccuracy: 0.779868143608786,
      confusion: { tn: 4782, fp: 1581, fn: 173, tp: 729 },
      falseNegativeCount: 173, falseNegativeRate: 173 / 902,
    };
  }));
  const ablations = ablationConfigs.flatMap((config) => models.map(([model, modelName]) => ({
    ...baseRow(config, model, modelName), config,
  })));
  const calibrationFiles = [
    'calibration_test_asteroid_predictions.csv',
    'calibration_fit_asteroid_predictions.csv',
    'calibration_protocol_seed42.json',
  ];
  for (const file of calibrationFiles) sourceHashes.push({ file, bytes: 1024, sha256, source: `results/reports/${file}` });
  return {
    source: 'ASTRION research bundle / results/reports',
    cohort: {
      designation: 'Matched orbital cohort', observations: 7265, asteroids: 1103,
      trainingAsteroids: 4418,
      processedSha256: '52e96c4c7b880e9eeaab3fc08ca1e5af3fbbb6803f45b729578fdf0fe781725b',
    },
    disclosure: 'Test IDs are verified; independent reconstruction of train/test disjointness is unavailable.',
    unavailable: { B: 'No verified matched-cohort prediction files supplied', C: 'No verified matched-cohort prediction files supplied' },
    results, ablations,
    calibration: {
      variants: ['raw', 'platt'].map((variant) => ({
        variant, asteroids: 1103 as const, rocAuc: 0.79, averagePrecision: 0.38,
        brierScore: 0.1, logLoss: 0.32, ece: 0.02,
      })),
      cohortAsteroids: 1103, method: 'Platt scaling', limitations: 'Fixed grouped partition.',
      sourceFile: calibrationFiles[0], sourceRows: 1103, fitSourceFile: calibrationFiles[1],
      predictionSha256: sha256, protocolSourceFile: calibrationFiles[2],
    },
    sourceHashes,
  };
}

function setFetchPayload(payload: unknown): void {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
    new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  ));
}

async function expectInvalidResponse(payload: unknown): Promise<void> {
  setFetchPayload(payload);
  await expect(getMatchedCohortEvaluation()).rejects.toMatchObject({
    name: 'ApiClientError',
    kind: 'invalid_response',
    message: expect.stringContaining('/api/v1/evaluation/matched-cohort'),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('matched-cohort evaluation API validation', () => {
  it('accepts a valid matched-cohort payload', async () => {
    const payload = validPayload();
    setFetchPayload(payload);
    await expect(getMatchedCohortEvaluation()).resolves.toEqual(payload);
  });

  it('rejects a missing top-level field', async () => {
    const payload = validPayload() as unknown as Record<string, unknown>;
    delete payload.disclosure;
    await expectInvalidResponse(payload);
  });

  it.each(['roc', 'pr'] as const)('rejects a missing nested %s coordinate array', async (curve) => {
    const payload = validPayload();
    const row = payload.results[0];
    if (curve === 'roc') {
      delete (row.roc as unknown as Record<string, unknown>).fpr;
    } else {
      delete (row.pr as unknown as Record<string, unknown>).recall;
    }
    await expectInvalidResponse(payload);
  });

  it('rejects a non-finite ranking metric', async () => {
    const payload = validPayload();
    payload.results[0].rocAuc = Number.NaN;
    const response = new Response('{}', { status: 200 });
    vi.spyOn(response, 'json').mockResolvedValue(payload);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    await expect(getMatchedCohortEvaluation()).rejects.toMatchObject({ kind: 'invalid_response' });
  });

  it.each(['confusion', 'threshold'] as const)('rejects a malformed %s field', async (field) => {
    const payload = validPayload();
    if (field === 'confusion') {
      (payload.results[0].confusion as unknown as Record<string, unknown>).tp = '729';
    } else {
      (payload.results[0] as unknown as Record<string, unknown>).threshold = Number.POSITIVE_INFINITY;
    }
    await expectInvalidResponse(payload);
  });

  it('rejects malformed calibration metadata', async () => {
    const payload = validPayload();
    (payload.calibration.variants[0] as unknown as Record<string, unknown>).ece = null;
    await expectInvalidResponse(payload);
  });

  it('throws ApiClientError with invalid_response for structurally invalid JSON data', async () => {
    setFetchPayload({ status: 'ok', results: [] });
    const error = await getMatchedCohortEvaluation().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({
      kind: 'invalid_response',
      message: expect.stringContaining('/api/v1/evaluation/matched-cohort'),
    });
  });
});
