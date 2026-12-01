import { describe, expect, it } from 'vitest';
import { formatExactNumber, parseNeoCsvBuffer } from './datasetService';
import { buildClassificationPayload, requestHazardClassification } from './backendApi';
import { FEATURE_CONFIGURATIONS } from '../data/researchMetadata';

function toArrayBuffer(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer;
}

describe('ASTRION CSV Data Integrity & Leakage Safeguards', () => {
  const sampleCsv = [
    'id,name,est_diameter_min,est_diameter_max,relative_velocity,miss_distance,orbiting_body,sentry_object,absolute_magnitude,hazardous',
    '2000433,"433 Eros (A898 PA)",22.0067027115,49.2084832235,5.5786191875,47148554.7385,Earth,False,10.31,False',
    '2000433,"433 Eros (A898 PA)",22.0067027115,49.2084832235,6.12,51000000.0,Earth,False,10.31,False',
    '2001862,"1862 Apollo (1932 HA)",1.332155667,2.978790628,18.92,12345678.5,Earth,False,16.25,True',
    '3999999,"Missing Field Test",,,,NaN,Earth,,NaN,False',
  ].join('\n');

  it('parses single-observation, multi-observation, hazardous, non-hazardous, and missing-value rows verbatim', async () => {
    const buffer = toArrayBuffer(sampleCsv);
    const parsed = await parseNeoCsvBuffer(buffer, 'neo (3).csv', 'local-file');

    expect(parsed.provenance.totalObservations).toBe(4);
    expect(parsed.provenance.uniqueAsteroidCount).toBe(3);
    expect(parsed.provenance.hazardousObservations).toBe(1);
    expect(parsed.provenance.nonHazardousObservations).toBe(3);
    expect(parsed.provenance.conflictingIdCount).toBe(0);
    expect(parsed.provenance.sha256).toMatch(/^[a-f0-9]{64}$/);

    // Multi-observation asteroid (433 Eros) keeps distinct rows without averaging
    const eros = parsed.asteroidById.get('2000433');
    expect(eros).toBeDefined();
    expect(eros?.observationCount).toBe(2);
    expect(eros?.hazardousLabel).toBe(false);
    expect(eros?.observations[0].sourceRowIndex).toBe(1);
    expect(eros?.observations[0].relativeVelocity).toBeCloseTo(5.5786191875, 8);
    expect(eros?.observations[0].relativeVelocity).not.toBeCloseTo(5.5786191875 * 3600, 2);
    expect(eros?.observations[1].sourceRowIndex).toBe(2);
    expect(eros?.observations[1].relativeVelocity).toBeCloseTo(6.12, 8);

    // Hazardous single-observation asteroid
    const apollo = parsed.asteroidById.get('2001862');
    expect(apollo?.observationCount).toBe(1);
    expect(apollo?.hazardousLabel).toBe(true);
    expect(FEATURE_CONFIGURATIONS.flatMap((config) => config.includedFeatures).filter((feature) => feature.includes('relative_velocity')).every((feature) => feature.includes('km/h'))).toBe(true);

    // Missing / NaN fields remain null -> "Not available"
    const missing = parsed.asteroidById.get('3999999');
    expect(missing?.observations[0].estDiameterMin).toBeNull();
    expect(missing?.observations[0].missDistance).toBeNull();
    expect(missing?.observations[0].absoluteMagnitude).toBeNull();
    expect(formatExactNumber(missing?.observations[0].missDistance)).toBe('Not available');
  });

  it('detects conflicting hazardous labels across repeated asteroid IDs', async () => {
    const conflictCsv = [
      'id,name,est_diameter_min,est_diameter_max,relative_velocity,miss_distance,absolute_magnitude,hazardous',
      '999,"Conflict Test",0.1,0.2,10,1000000,20,True',
      '999,"Conflict Test",0.1,0.2,12,2000000,20,False',
    ].join('\n');

    const parsed = await parseNeoCsvBuffer(toArrayBuffer(conflictCsv), 'conflict.csv', 'local-file');
    expect(parsed.provenance.conflictingIdCount).toBe(1);
    const ast = parsed.asteroidById.get('999');
    expect(ast?.hasConflictingLabels).toBe(true);
    expect(ast?.hazardousLabel).toBeNull();
  });

  it('accepts a source schema without an optional name field', async () => {
    const parsed = await parseNeoCsvBuffer(
      toArrayBuffer('id,hazardous\n123,False'),
      'minimal.csv',
      'local-file'
    );
    expect(parsed.asteroids[0].id).toBe('123');
    expect(parsed.asteroids[0].name).toBe('Not available');
  });

  it('excludes H and MOID in leakage-controlled classification payload and refuses fake predictions', async () => {
    const form = {
      estDiameterMin: '1.33',
      estDiameterMax: '2.97',
      relativeVelocity: '18.92',
      missDistance: '12345678.5',
      absoluteMagnitude: '16.25',
      moid: '0.03',
      semiMajorAxis: '',
      eccentricity: '',
      inclination: '',
    };

    const leakageControlled = buildClassificationPayload(form, 'D', null);
    expect(leakageControlled.featureConfig).toBe('D');
    expect(leakageControlled.features.absolute_magnitude_h).toBeUndefined();
    expect(leakageControlled.features.moid_au).toBeUndefined();
    expect(leakageControlled.excludedFeatures).toContain('absolute_magnitude (H)');
    expect(leakageControlled.excludedFeatures).toContain('MOID');

    const definitionInclusive = buildClassificationPayload(form, 'C', null);
    expect(definitionInclusive.featureConfig).toBe('C');
    expect(definitionInclusive.features.absolute_magnitude_h).toBe(16.25);
    expect(definitionInclusive.features.moid_au).toBe(0.03);

    const response = await requestHazardClassification(leakageControlled);
    expect(response.available).toBe(false);
    expect(response.result).toBeNull();
  });

  it.each(['A', 'B', 'D', 'E'] as const)(
    'never includes H or MOID in Config %s payloads',
    (featureConfig) => {
      const payload = buildClassificationPayload(
        {
          estDiameterMin: '1',
          estDiameterMax: '2',
          relativeVelocity: '10',
          missDistance: '1000000',
          absoluteMagnitude: '18',
          moid: '0.02',
          semiMajorAxis: '2.1',
          eccentricity: '0.2',
          inclination: '5',
        },
        featureConfig,
        null
      );
      expect(payload.featureConfig).toBe(featureConfig);
      expect(payload.features.absolute_magnitude_h).toBeUndefined();
      expect(payload.features.moid_au).toBeUndefined();
      expect(payload.features.semi_major_axis_au).toBeUndefined();
    }
  );
});
