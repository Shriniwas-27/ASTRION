# ASTRION architecture map

- `index.html` loads the React 19 + TypeScript app through `src/main.tsx`.
- The root URL presents the existing scroll-animation experience in `landing-sequence.html`; its original `app.js`, `styles.css`, and 280 ordered JPGs are copied under `public/` for Vite dev and production serving. The landing CTA opens `/?view=dashboard`.
- `src/App.tsx` owns the dashboard shell, hash-based page navigation, shared selected asteroid/observation state, CSV upload, and dataset provenance.
- `src/components/` contains the persistent sidebar, mobile navigation, research cards, counters, and background.
- `src/pages/` contains the nine research screens: Overview, Search, Information, Classification, Explainable AI, Performance, Orbital Visualization, Uncertainty, and Data Sources/About.
- `src/services/datasetService.ts` parses local CSV bytes, groups repeated IDs while preserving each source row, and computes SHA-256. `src/services/backendApi.ts` defines safe payload building and explicit unavailable responses.
- `src/types/astrion.ts` defines the shared data and API shapes; `src/data/researchMetadata.ts` contains reference audit figures and clearly labelled illustrative material.
- `stitch_astrion_space_intelligence_platform (1).zip` is retained as the supplied design reference. Its bundled `code.html` is a static tab mockup with hardcoded demonstration asteroid rows; the active React pages are used for the real data-aware application.

## Verified project state

The active root has no `neo (3).csv`, no backend source/API, no model artifacts, and no environment secrets. CSV exploration is available through local file upload once the source CSV is placed in the project or selected in the UI. Predictions, computed SHAP values, orbital catalog lookups, metrics, and calibration results stay unavailable until real services/artifacts are connected.
