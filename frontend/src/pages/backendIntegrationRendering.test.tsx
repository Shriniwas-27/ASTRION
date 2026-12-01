import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AsteroidSearchPage } from './AsteroidSearchPage';
import { HazardClassificationPage } from './HazardClassificationPage';
import { Sidebar } from '../components/Sidebar';
import { ClassificationResponse, DatasetProvenance, SelectedRecordState } from '../types/astrion';
import { SERVED_MODEL_ID } from '../services/backendApi';

const provenance: DatasetProvenance = {
  fileName: null, fileSizeBytes: null, sha256: null, loadedFrom: null,
  importStatus: 'not_loaded', errorMessage: null, totalObservations: null,
  uniqueAsteroidCount: null, hazardousObservations: null, nonHazardousObservations: null,
  conflictingIdCount: null, loadedAtIso: null,
};
const noLocalSelection: SelectedRecordState = { selectedAsteroid: null, selectedObservation: null };
const localSelection: SelectedRecordState = {
  selectedAsteroid: { id: '999001', name: 'Local NEO', hazardousLabel: false, hasConflictingLabels: false, observationCount: 1, observations: [] },
  selectedObservation: { sourceRowIndex: 17 } as SelectedRecordState['selectedObservation'],
};

function renderSidebar(selection: SelectedRecordState, backendAsteroidId: number | null, backendAsteroidName: string | null) {
  return renderToStaticMarkup(<Sidebar activePage="overview" onNavigate={vi.fn()} provenance={provenance}
    selection={selection} backendAsteroidId={backendAsteroidId} backendAsteroidName={backendAsteroidName}
    onClearSelection={vi.fn()} mobileOpen={false} onCloseMobile={vi.fn()} backendStatus="connected" />);
}

const result: ClassificationResponse = {
  status: 'ok', asteroid_id: 2138175, name: 'Test NEO', n_observations: 1,
  dataset_label: 1, orbit_epoch: null, orbit_source: null, orbit_retrieved_at: null,
  predicted_class: 'Non-Hazardous', model_name: 'XGBoost bootstrap ensemble',
  model_version: '12-member group-bootstrap v1', model_id: SERVED_MODEL_ID,
  feature_configuration: 'E_no_diameter', target_definition: 'dataset label', raw_score: 0.78,
  calibrated_probability: 0.41, classification_threshold: 0.5, threshold_policy: 'fixed',
  predictive_entropy_nats: 0.68, ensemble_disagreement_std: 0.26, ensemble_members: 12,
  feature_names: ['relative_velocity'], velocity_unit_expected_by_model: 'km/h',
  computation_ms: 12, disclaimer: 'Dataset-label estimate; not actual impact probability.',
};

function renderClassification(overrides: Partial<React.ComponentProps<typeof HazardClassificationPage>> = {}) {
  return renderToStaticMarkup(<HazardClassificationPage
    selection={noLocalSelection} backendAsteroidId={null} backendDetails={null}
    backendOrbitError={null} classificationResult={null} classificationLoading={false}
    classificationError={null} onClassify={vi.fn()} onNavigate={vi.fn()}
    {...overrides}
  />);
}

describe('backend dashboard integration rendering', () => {
  it('labels backend selection while local CSV selection is empty', () => {
    const html = renderSidebar(noLocalSelection, 2138175, 'Backend NEO');
    expect(html).toContain('No local CSV observation selected.');
    expect(html).toContain('Backend catalogue selection');
    expect(html).toContain('Backend NEO');
    expect(html).toContain('Asteroid ID: 2138175');
  });

  it('labels local selection while backend selection is empty', () => {
    const html = renderSidebar(localSelection, null, null);
    expect(html).toContain('Local CSV selection');
    expect(html).toContain('Local NEO');
    expect(html).toContain('CSV Row #17');
    expect(html).toContain('No backend asteroid selected.');
  });

  it('shows both selections independently without confusing row and record IDs', () => {
    const html = renderSidebar(localSelection, 2138175, 'Backend NEO');
    expect(html).toContain('CSV Row #17');
    expect(html).toContain('Asteroid ID: 2138175');
    expect(html).not.toContain('record_id 17');
  });

  it('shows both selection states cleared', () => {
    const html = renderSidebar(noLocalSelection, null, null);
    expect(html).toContain('No local CSV observation selected.');
    expect(html).toContain('No backend asteroid selected.');
  });
  it('requires a backend selection and does not enable classification for a local-only state', () => {
    const html = renderClassification({ selection: { ...noLocalSelection } });
    expect(html).toContain('No backend catalogue asteroid selected');
    expect(html).toContain('disabled=""');
    expect(html).toContain('E_no_diameter_xgb_bootstrap12');
  });

  it('renders predicted class and dataset label separately when they disagree', () => {
    const html = renderClassification({ backendAsteroidId: 2138175,
      backendDetails: { asteroid_id: 2138175, name: 'Test NEO' }, classificationResult: result });
    expect(html).toContain('Prediction and stored label disagree');
    expect(html).toContain('Non-Hazardous');
    expect(html).toContain('Hazardous (1)');
    expect(html).toContain('Calibrated dataset-label probability');
    expect(html).toContain('not actual impact probability');
  });

  it('renders backend catalogue observations with SQLite record_id and km/h provenance', () => {
    const html = renderToStaticMarkup(<AsteroidSearchPage
      asteroids={[]} provenance={provenance} selection={noLocalSelection}
      onUploadFile={vi.fn()} onSelectRecord={vi.fn()} onClearSelection={vi.fn()}
      onNavigate={vi.fn()} backendStatus="connected" onBackendLookup={vi.fn()}
      backendLookupLoading={false} backendLookupError={null} backendOrbitError={null}
      backendDetails={{ status: 'ok', asteroid_id: 2138175, name: 'Test NEO',
        observations: [{ record_id: 781, relative_velocity: 26750, miss_distance: 1200, hazardous_label: 1 }],
        n_observations: 1, orbital: null,
        units: { relative_velocity: 'km/h', miss_distance: 'km', semi_major_axis: 'AU', perihelion_distance: 'AU', orbital_period: 'days' },
        disclaimer: 'Test' }} backendOrbit={null} backendAsteroidId={null} backendRecordId={781}
      onSelectBackendAsteroid={vi.fn()} onSelectBackendRecord={vi.fn()}
    />);
    expect(html).toContain('Backend Catalogue Lookup');
    expect(html).toContain('Backend observation record ID');
    expect(html).toContain('record_id 781');
    expect(html).toContain('26,750 km/h');
    expect(html).toContain('not the local CSV sourceRowIndex');
    expect(html).toContain('Orbital record');
  });

  it('renders unknown catalogue errors and backend-unavailable state', () => {
    const html = renderToStaticMarkup(<AsteroidSearchPage
      asteroids={[]} provenance={provenance} selection={noLocalSelection}
      onUploadFile={vi.fn()} onSelectRecord={vi.fn()} onClearSelection={vi.fn()}
      onNavigate={vi.fn()} backendStatus="unavailable" onBackendLookup={vi.fn()}
      backendLookupLoading={false} backendLookupError="Asteroid is not in catalogue."
      backendOrbitError={null} backendDetails={null} backendOrbit={null}
      backendAsteroidId={null} backendRecordId={null} onSelectBackendAsteroid={vi.fn()}
      onSelectBackendRecord={vi.fn()}
    />);
    expect(html).toContain('Backend unavailable');
    expect(html).toContain('Asteroid is not in catalogue.');
    expect(html).toContain('Local CSV search and upload remain available.');
  });
});
