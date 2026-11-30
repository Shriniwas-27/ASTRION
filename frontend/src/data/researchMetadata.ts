import { FeatureConfigSpec } from '../types/astrion';

export const PROJECT_DISCLAIMER =
  'ASTRION is an academic research prototype for machine-learning-based Near-Earth Object classification. Its predictions are experimental outputs and do not represent official NASA or ESA hazard assessments or confirmed asteroid impact probabilities.';

export const REFERENCE_DATASET_AUDIT = {
  fileName: 'neo.csv',
  totalObservations: 90836,
  uniqueAsteroidIds: 27423,
  hazardousObservations: 8840,
  nonHazardousObservations: 81996,
  hazardousPrevalencePercent: 9.73,
  nonHazardousPrevalencePercent: 90.27,
  hazardousAsteroids: 2173,
  nonHazardousAsteroids: 25250,
  hazardousAsteroidPercent: 7.92,
  nonHazardousAsteroidPercent: 92.08,
  conflictingIdsCount: 0,
} as const;

export const FEATURE_CONFIGURATIONS: FeatureConfigSpec[] = [
  {
    key: 'A',
    name: 'A — Baseline',
    shortLabel: 'Baseline',
    description:
      'Uses only core physical size and close-approach kinematic measurements present in the original CSV.',
    trainingStatus: 'trained',
    includesHAndMoid: false,
    includedFeatures: [
      'est_diameter_min (km)',
      'est_diameter_max (km)',
      'relative_velocity (km/s)',
      'miss_distance (km)',
    ],
    excludedFeatures: ['absolute_magnitude (H)', 'MOID', 'Orbital elements'],
  },
  {
    key: 'B',
    name: 'B — Orbital + MOID',
    shortLabel: 'Orbital + MOID',
    description:
      'Combines the baseline features (Config A) with orbital features and MOID. Absolute magnitude (H) is not included.',
    trainingStatus: 'trained',
    includesHAndMoid: false,
    includedFeatures: [
      'est_diameter_min (km)',
      'est_diameter_max (km)',
      'relative_velocity (km/s)',
      'miss_distance (km)',
      'Orbital features (a, e, i, Ω, ω, q, Q)',
      'MOID',
    ],
    excludedFeatures: ['absolute_magnitude (H)'],
  },
  {
    key: 'C',
    name: 'C — Definition-inclusive',
    shortLabel: 'Definition-inclusive',
    description:
      'Extends Config B with absolute magnitude (H), so both H and MOID are present. Used to investigate reproduction of a potentially PHA-derived label definition.',
    trainingStatus: 'trained',
    includesHAndMoid: true,
    includedFeatures: [
      'est_diameter_min (km)',
      'est_diameter_max (km)',
      'relative_velocity (km/s)',
      'miss_distance (km)',
      'Orbital features (a, e, i, Ω, ω, q, Q)',
      'MOID',
      'absolute_magnitude (H)',
    ],
    excludedFeatures: [],
  },
  {
    key: 'D',
    name: 'D — Leakage-controlled',
    shortLabel: 'Leakage-controlled',
    description:
      'Default research configuration: baseline features plus orbital features, strictly excluding H and MOID to avoid target-definition leakage.',
    trainingStatus: 'trained',
    includesHAndMoid: false,
    includedFeatures: [
      'est_diameter_min (km)',
      'est_diameter_max (km)',
      'relative_velocity (km/s)',
      'miss_distance (km)',
      'Orbital features (a, e, i, Ω, ω, q, Q)',
    ],
    excludedFeatures: ['absolute_magnitude (H)', 'MOID'],
  },
  {
    key: 'E',
    name: 'E — Physics-informed',
    shortLabel: 'Physics-informed',
    description:
      'Extends the leakage-controlled feature set (Config D) with derived physics features, without H or MOID.',
    trainingStatus: 'trained',
    includesHAndMoid: false,
    includedFeatures: [
      'Leakage-controlled features (Config D)',
      'Derived physics features',
    ],
    excludedFeatures: ['absolute_magnitude (H)', 'MOID'],
  },
];

export const PLANNED_MODELS = [
  {
    id: 'logistic-regression',
    name: 'Logistic Regression',
    role: 'Interpretable linear baseline',
    status: 'Planned — not trained',
  },
  {
    id: 'random-forest',
    name: 'Random Forest',
    role: 'Bagged non-linear tree ensemble',
    status: 'Planned — not trained',
  },
  {
    id: 'xgboost',
    name: 'XGBoost',
    role: 'Regularized gradient-boosted decision trees',
    status: 'Planned — not trained',
  },
  {
    id: 'lightgbm',
    name: 'LightGBM',
    role: 'Histogram-based gradient boosting',
    status: 'Planned — not trained',
  },
] as const;

export const ILLUSTRATIVE_PROJECT_ACTIVITY = [
  {
    id: 'sample-1',
    title: 'Original dataset schema & unit audit defined',
    detail: '90,836 observations across 27,423 unique asteroid IDs documented (km, km/s, mag).',
    tag: 'DATASET AUDIT',
  },
  {
    id: 'sample-2',
    title: 'Leakage-controlled feature protocol specified',
    detail: 'Configurations A–E established; H and MOID isolated from Config D default inference.',
    tag: 'METHODOLOGY',
  },
  {
    id: 'sample-3',
    title: 'Asteroid-ID-grouped split contract drafted',
    detail: 'Zero-overlap StratifiedGroupKFold verification required before publishing evaluation metrics.',
    tag: 'EVALUATION',
  },
  {
    id: 'sample-4',
    title: 'External data connectors staged as planned',
    detail: 'NASA/JPL SBDB, NASA/JPL CAD, and ESA NEOCC schemas prepared for Python backend integration.',
    tag: 'INTEGRATION',
  },
] as const;

export const ILLUSTRATIVE_SHAP_GLOBAL = [
  { feature: 'MOID (au)', meanAbsShap: 1.42, note: 'Definition-linked feature (excluded in Config D)' },
  { feature: 'Absolute Magnitude H (mag)', meanAbsShap: 0.96, note: 'Definition-linked feature (excluded in Config D)' },
  { feature: 'Estimated Max Diameter (km)', meanAbsShap: 0.51, note: 'Physical size proxy' },
  { feature: 'Relative Velocity (km/s)', meanAbsShap: 0.34, note: 'Encounter kinematics' },
  { feature: 'Miss Distance (km)', meanAbsShap: 0.28, note: 'Observation approach distance' },
  { feature: 'Estimated Min Diameter (km)', meanAbsShap: 0.21, note: 'Physical size lower bound' },
] as const;

export const ILLUSTRATIVE_SHAP_LOCAL = [
  { feature: 'MOID (au)', contribution: 1.18, direction: 'increases' as const },
  { feature: 'Absolute Magnitude H (mag)', contribution: 0.74, direction: 'increases' as const },
  { feature: 'Estimated Max Diameter (km)', contribution: 0.39, direction: 'increases' as const },
  { feature: 'Relative Velocity (km/s)', contribution: -0.22, direction: 'decreases' as const },
  { feature: 'Miss Distance (km)', contribution: -0.31, direction: 'decreases' as const },
] as const;

export const TEAM_MEMBERS = [
  {
    name: 'Nirjala Sharma',
    role: 'Backend, database, NASA/JPL data integration and core ML implementation.',
  },
  {
    name: 'Sejal Jadhav',
    role: 'Frontend and UI development.',
  },
  {
    name: 'Shriniwas Ramesh Natekar',
    role: 'Dataset audit, leakage-aware evaluation, validation, calibration, uncertainty and explainability research.',
  },
] as const;

export const PROJECT_GUIDE = {
  name: 'Mr. Sameer P. Jadhav',
  role: 'Project Guide',
};
