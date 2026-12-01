import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CircleUserRound, Database, Orbit } from 'lucide-react';
import { MobileTopBar, NAV_ITEMS, Sidebar } from './components/Sidebar';
import { AsteroidInfoPage } from './pages/AsteroidInfoPage';
import { AsteroidSearchPage } from './pages/AsteroidSearchPage';
import { DataSourcesAboutPage } from './pages/DataSourcesAboutPage';
import { ExplainableAIPage } from './pages/ExplainableAIPage';
import { HazardClassificationPage } from './pages/HazardClassificationPage';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { OrbitalVisualizationPage } from './pages/OrbitalVisualizationPage';
import { OverviewPage } from './pages/OverviewPage';
import { UncertaintyAnalysisPage } from './pages/UncertaintyAnalysisPage';
import {
  parseNeoCsvBuffer,
  tryLoadStaticDatasetCsv,
} from './services/datasetService';
import { ApiClientError, classifyAsteroid, getActiveModel, getAsteroidDetails, getAsteroidOrbit, getDatasetStats, getHealth, getShapExplanation } from './services/backendApi';
import {
  BackendAsteroidDetailsResponse,
  BackendAsteroidOrbitResponse,
  BackendConnectionStatus,
  ClassificationResponse,
  ActiveModelResponse,
  DatasetStatsResponse,
  DatasetProvenance,
  PageId,
  RawNeoObservation,
  SelectedRecordState,
  ShapResponse,
  UniqueAsteroidIdentity,
} from './types/astrion';

const INITIAL_PROVENANCE: DatasetProvenance = {
  fileName: null,
  fileSizeBytes: null,
  sha256: null,
  loadedFrom: null,
  importStatus: 'not_loaded',
  errorMessage: null,
  totalObservations: null,
  uniqueAsteroidCount: null,
  hazardousObservations: null,
  nonHazardousObservations: null,
  conflictingIdCount: null,
  loadedAtIso: null,
};

export function App() {
  const isDashboard = new URLSearchParams(window.location.search).get('view') === 'dashboard';
  const readPageFromHash = (): PageId => {
    const page = window.location.hash.slice(1) as PageId;
    return NAV_ITEMS.some((item) => item.id === page) ? page : 'overview';
  };
  const [activePage, setActivePage] = useState<PageId>(readPageFromHash);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [asteroids, setAsteroids] = useState<UniqueAsteroidIdentity[]>([]);
  const [provenance, setProvenance] = useState<DatasetProvenance>(INITIAL_PROVENANCE);
  const [selection, setSelection] = useState<SelectedRecordState>({
    selectedAsteroid: null,
    selectedObservation: null,
  });
  const [backendStatus, setBackendStatus] = useState<BackendConnectionStatus>('checking');
  const [backendStats, setBackendStats] = useState<DatasetStatsResponse | null>(null);
  const [backendStatsLoading, setBackendStatsLoading] = useState(true);
  const [backendStatsError, setBackendStatsError] = useState<string | null>(null);
  const [activeModel, setActiveModel] = useState<ActiveModelResponse | null>(null);
  const [activeModelLoading, setActiveModelLoading] = useState(true);
  const [activeModelError, setActiveModelError] = useState<string | null>(null);
  const [backendAsteroidId, setBackendAsteroidId] = useState<number | null>(null);
  const [backendDetails, setBackendDetails] = useState<BackendAsteroidDetailsResponse | null>(null);
  const [backendRecordId, setBackendRecordId] = useState<number | null>(null);
  const [backendOrbit, setBackendOrbit] = useState<BackendAsteroidOrbitResponse | null>(null);
  const [backendLookupLoading, setBackendLookupLoading] = useState(false);
  const [backendLookupError, setBackendLookupError] = useState<string | null>(null);
  const [backendOrbitLoading, setBackendOrbitLoading] = useState(false);
  const [backendOrbitError, setBackendOrbitError] = useState<string | null>(null);
  const backendLookupIdentity = useRef(0);
  const backendOrbitRequestIdentity = useRef(0);
  const [classificationResult, setClassificationResult] = useState<ClassificationResponse | null>(null);
  const [classificationLoading, setClassificationLoading] = useState(false);
  const [classificationError, setClassificationError] = useState<string | null>(null);
  const [shapResult, setShapResult] = useState<ShapResponse | null>(null);
  const [shapLoading, setShapLoading] = useState(false);
  const [shapError, setShapError] = useState<string | null>(null);
  const shapRequestIdentity = useRef(0);

  const clearShapState = useCallback(() => {
    shapRequestIdentity.current += 1;
    setShapResult(null);
    setShapLoading(false);
    setShapError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getHealth().then((health) => {
      if (!cancelled) setBackendStatus(health.database_available && health.model_loaded && health.calibrator_loaded ? 'connected' : 'unavailable');
    }).catch(() => {
      if (!cancelled) setBackendStatus('unavailable');
    });
    void getDatasetStats().then((stats) => {
      if (!cancelled) { setBackendStats(stats); setBackendStatsError(null); }
    }).catch((error: unknown) => {
      if (!cancelled) setBackendStatsError(error instanceof Error ? error.message : 'Backend catalogue statistics are unavailable.');
    }).finally(() => { if (!cancelled) setBackendStatsLoading(false); });
    void getActiveModel().then((model) => {
      if (!cancelled) { setActiveModel(model); setActiveModelError(null); }
    }).catch((error: unknown) => {
      if (!cancelled) setActiveModelError(error instanceof Error ? error.message : 'Active serving-model metadata is unavailable.');
    }).finally(() => { if (!cancelled) setActiveModelLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleBackendLookup = useCallback(async (asteroidId: number) => {
    if (backendDetails?.asteroid_id === asteroidId &&
      (backendOrbit?.asteroid_id === asteroidId || backendOrbitLoading)) return;

    const lookupIdentity = ++backendLookupIdentity.current;
    backendOrbitRequestIdentity.current += 1;
    clearShapState();
    setBackendLookupLoading(true);
    setBackendLookupError(null);
    setBackendOrbitError(null);
    setClassificationResult(null);
    setClassificationError(null);
    setBackendAsteroidId(null);
    setBackendDetails(null);
    setBackendRecordId(null);
    setBackendOrbit(null);
    setBackendOrbitLoading(false);
    try {
      const details = await getAsteroidDetails(asteroidId);
      if (lookupIdentity !== backendLookupIdentity.current) return;
      setBackendDetails(details);
      setBackendRecordId(null);
      const orbitIdentity = ++backendOrbitRequestIdentity.current;
      setBackendOrbitLoading(true);
      void getAsteroidOrbit(asteroidId).then((orbit) => {
        if (lookupIdentity !== backendLookupIdentity.current || orbitIdentity !== backendOrbitRequestIdentity.current) return;
        if (orbit.asteroid_id !== asteroidId) {
          setBackendOrbitError('The orbital response did not match the selected asteroid.');
          return;
        }
        setBackendOrbit(orbit);
      }).catch((error: unknown) => {
        if (lookupIdentity !== backendLookupIdentity.current || orbitIdentity !== backendOrbitRequestIdentity.current) return;
        setBackendOrbitError(error instanceof ApiClientError ? error.message : 'Orbital data is unavailable.');
      }).finally(() => {
        if (lookupIdentity === backendLookupIdentity.current && orbitIdentity === backendOrbitRequestIdentity.current) setBackendOrbitLoading(false);
      });
    } catch (error) {
      if (lookupIdentity === backendLookupIdentity.current) setBackendLookupError(error instanceof Error ? error.message : 'Backend catalogue lookup failed.');
    } finally {
      if (lookupIdentity === backendLookupIdentity.current) setBackendLookupLoading(false);
    }
  }, [backendDetails, backendOrbit, backendOrbitLoading, clearShapState]);

  const handleSelectBackendAsteroid = useCallback(() => {
    const nextAsteroidId = backendDetails?.asteroid_id ?? null;
    if (nextAsteroidId !== backendAsteroidId) clearShapState();
    setBackendAsteroidId(nextAsteroidId);
    setClassificationResult(null);
    setClassificationError(null);
  }, [backendAsteroidId, backendDetails, clearShapState]);

  const handleSelectBackendRecord = useCallback((recordId: number | null) => {
    if (recordId !== null && !backendDetails?.observations.some((observation) => observation.record_id === recordId)) return;
    if (recordId !== backendRecordId) clearShapState();
    setBackendRecordId(recordId);
  }, [backendDetails, backendRecordId, clearShapState]);

  const handleRequestShap = useCallback(async () => {
    if (backendAsteroidId === null || backendRecordId === null || shapLoading ||
      backendDetails?.asteroid_id !== backendAsteroidId ||
      !backendDetails.observations.some((observation) => observation.record_id === backendRecordId)) return;

    const requestIdentity = ++shapRequestIdentity.current;
    const asteroidId = backendAsteroidId;
    const recordId = backendRecordId;
    setShapResult(null);
    setShapError(null);
    setShapLoading(true);
    try {
      const response = await getShapExplanation(asteroidId, recordId);
      if (requestIdentity === shapRequestIdentity.current && backendAsteroidId === asteroidId && backendRecordId === recordId) {
        setShapResult(response);
      }
    } catch (error) {
      if (requestIdentity === shapRequestIdentity.current && backendAsteroidId === asteroidId && backendRecordId === recordId) {
        setShapError(error instanceof Error ? error.message : 'SHAP explanation request failed.');
      }
    } finally {
      if (requestIdentity === shapRequestIdentity.current) setShapLoading(false);
    }
  }, [backendAsteroidId, backendDetails, backendRecordId, shapLoading]);

  const handleClassifyBackendAsteroid = useCallback(async () => {
    if (backendAsteroidId === null || classificationLoading) return;
    setClassificationLoading(true);
    setClassificationError(null);
    setClassificationResult(null);
    try {
      setClassificationResult(await classifyAsteroid({ asteroid_id: backendAsteroidId, model_id: 'E_no_diameter_xgb_bootstrap12' }));
    } catch (error) {
      setClassificationError(error instanceof Error ? error.message : 'Classification request failed.');
    } finally {
      setClassificationLoading(false);
    }
  }, [backendAsteroidId, classificationLoading]);

  const navigateToPage = useCallback((page: PageId) => {
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    setActivePage(page);
  }, []);

  useEffect(() => {
    const syncPage = () => setActivePage(readPageFromHash());
    window.addEventListener('popstate', syncPage);
    window.addEventListener('hashchange', syncPage);
    return () => {
      window.removeEventListener('popstate', syncPage);
      window.removeEventListener('hashchange', syncPage);
    };
  }, []);

  // Attempt automatic load if `public/data/neo (3).csv` or `public/data/neo.csv` is staged
  useEffect(() => {
    if (!isDashboard) return;
    let cancelled = false;
    const init = async () => {
      const result = await tryLoadStaticDatasetCsv();
      if (!cancelled && result) {
        setAsteroids(result.asteroids);
        setProvenance(result.provenance);
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [isDashboard]);

  const handleUploadFile = useCallback(async (file: File) => {
    setProvenance((prev) => ({
      ...prev,
      importStatus: 'loading',
      errorMessage: null,
    }));

    try {
      const buffer = await file.arrayBuffer();
      const parsed = await parseNeoCsvBuffer(buffer, file.name, 'local-file');
      setAsteroids(parsed.asteroids);
      setProvenance(parsed.provenance);
      setSelection({ selectedAsteroid: null, selectedObservation: null });
    } catch (err) {
      setProvenance({
        ...INITIAL_PROVENANCE,
        importStatus: 'error',
        errorMessage:
          err instanceof Error ? err.message : 'Unable to parse CSV file.',
      });
    }
  }, []);

  const handleSelectRecord = useCallback(
    (asteroid: UniqueAsteroidIdentity, observation: RawNeoObservation) => {
      setSelection({
        selectedAsteroid: asteroid,
        selectedObservation: observation,
      });
    },
    []
  );

  const handleClearSelection = useCallback(() => {
    setSelection({ selectedAsteroid: null, selectedObservation: null });
  }, []);

  const activeNavLabel = NAV_ITEMS.find((item) => item.id === activePage)?.label ?? 'Overview';
  const selectedBackendDetails = backendAsteroidId !== null && backendDetails?.asteroid_id === backendAsteroidId ? backendDetails : null;
  const selectedBackendOrbit = backendAsteroidId !== null && backendOrbit?.asteroid_id === backendAsteroidId ? backendOrbit : null;

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return (
          <OverviewPage
            provenance={provenance}
            selection={selection}
            onUploadFile={handleUploadFile}
            onNavigate={navigateToPage}
            backendStatus={backendStatus}
            backendStats={backendStats}
            backendStatsLoading={backendStatsLoading}
            backendStatsError={backendStatsError}
          />
        );
      case 'search':
        return (
          <AsteroidSearchPage
            asteroids={asteroids}
            provenance={provenance}
            selection={selection}
            onUploadFile={handleUploadFile}
            onSelectRecord={handleSelectRecord}
            onClearSelection={handleClearSelection}
            onNavigate={navigateToPage}
            backendStatus={backendStatus}
            onBackendLookup={handleBackendLookup}
            backendLookupLoading={backendLookupLoading}
            backendLookupError={backendLookupError}
            backendOrbitError={backendOrbitError}
            backendDetails={backendDetails}
            backendOrbit={backendOrbit}
            backendOrbitLoading={backendOrbitLoading}
            backendAsteroidId={backendAsteroidId}
            backendRecordId={backendRecordId}
            onSelectBackendAsteroid={handleSelectBackendAsteroid}
            onSelectBackendRecord={handleSelectBackendRecord}
          />
        );
      case 'info':
        return (
          <AsteroidInfoPage
            provenance={provenance}
            selection={selection}
            onSelectObservation={handleSelectRecord}
            onNavigate={navigateToPage}
            backendDetails={selectedBackendDetails}
            backendAsteroidId={backendAsteroidId}
            backendOrbit={selectedBackendOrbit}
            backendOrbitLoading={backendOrbitLoading}
            backendOrbitError={backendOrbitError}
            backendStatus={backendStatus}
          />
        );
      case 'classification':
        return (
          <HazardClassificationPage
            selection={selection}
            backendAsteroidId={backendAsteroidId}
            backendDetails={backendDetails}
            backendOrbitError={backendOrbitError}
            classificationResult={classificationResult}
            classificationLoading={classificationLoading}
            classificationError={classificationError}
            onClassify={handleClassifyBackendAsteroid}
            onNavigate={navigateToPage}
          />
        );
      case 'explainability':
        return (
          <ExplainableAIPage
            selection={selection}
            backendStatus={backendStatus}
            backendAsteroidId={backendAsteroidId}
            backendDetails={backendDetails?.asteroid_id === backendAsteroidId ? backendDetails : null}
            backendRecordId={backendRecordId}
            shapResult={shapResult}
            shapLoading={shapLoading}
            shapError={shapError}
            onSelectBackendRecord={handleSelectBackendRecord}
            onRequestShap={handleRequestShap}
            onNavigate={navigateToPage}
          />
        );
      case 'performance':
        return <ModelPerformancePage provenance={provenance} activeModel={activeModel} activeModelLoading={activeModelLoading} activeModelError={activeModelError} />;
      case 'orbital':
        return (
          <OrbitalVisualizationPage
            provenance={provenance}
            selection={selection}
            backendStatus={backendStatus}
            backendAsteroidId={backendAsteroidId}
            backendDetails={selectedBackendDetails}
            backendOrbit={selectedBackendOrbit}
            backendOrbitLoading={backendOrbitLoading}
            backendOrbitError={backendOrbitError}
            backendLookupError={backendLookupError}
            onNavigate={navigateToPage}
          />
        );
      case 'uncertainty':
        return <UncertaintyAnalysisPage provenance={provenance} classificationResult={classificationResult} activeModel={activeModel} />;
      case 'about':
        return <DataSourcesAboutPage provenance={provenance} backendStatus={backendStatus} activeModel={activeModel} />;
      default:
        return null;
    }
  };

  if (!isDashboard) {
    return (
      <iframe
        title="ASTRION cinematic landing experience"
        src="/landing-sequence.html"
        className="fixed inset-0 h-full w-full border-0"
      />
    );
  }

  return (
    <div className="stitch-dashboard min-h-screen text-slate-100">
      <header className="stitch-topbar">
        <a className="stitch-wordmark" href="/?view=dashboard#overview" aria-label="ASTRION research suite">
          <span className="stitch-mark"><Orbit size={17} /></span>
          <span>ASTRION</span>
        </a>
        <div className="stitch-telemetry">
          <span className="stitch-telemetry-label">// TELEMETRY_FEED</span>
          <span className="stitch-chip">NEO-INDEX: {provenance.totalObservations?.toLocaleString('en-US') ?? 'AWAITING CSV'}</span>
          <span className="stitch-chip stitch-chip-active"><i /> LEAKAGE CHECK: ACTIVE</span>
          <span className={`stitch-chip ${backendStatus === 'connected' ? 'stitch-chip-active' : 'stitch-chip-muted'}`}>BACKEND: {backendStatus === 'checking' ? 'CHECKING' : backendStatus === 'connected' ? 'CONNECTED' : 'UNAVAILABLE'}</span>
        </div>
        <nav className="stitch-topnav" aria-label="ASTRION suite">
          <a href="/?view=landing">Cinematic Landing</a>
          <a href="/?view=dashboard#overview" aria-current="page">Research Suite</a>
        </nav>
        <div className="stitch-clock"><span>◷</span> UTC {new Date().toISOString().slice(11, 19)}</div>
        <span className="stitch-avatar" aria-hidden="true"><CircleUserRound size={17} /></span>
      </header>

      <div className="stitch-subbar">
        <div className="stitch-subtitle"><strong>⌁ ASTRION</strong><span>//</span> RESEARCH WORKSTATION [SYS_NODE: ALPHA-7] <span>//</span> <em>BACKEND ORBITAL PARAMETERS: CONNECTED WHEN AVAILABLE</em></div>
        <div className="stitch-subtitle stitch-dataset-state"><Database size={13} /> DATASET: NEO (3).CSV — {provenance.importStatus === 'loaded' ? 'LOADED' : 'AWAITING FILE'} <span>//</span> <strong>LEAKAGE CONTROL: ACTIVE</strong></div>
        <div className="stitch-subbar-actions">
          <a href="/?view=landing"><ArrowLeft size={14} /> Cinematic Landing</a>
          <span><i /> FRONTEND PROTOTYPE ACTIVE</span>
        </div>
      </div>

      <div className="stitch-workspace">
        <Sidebar
          activePage={activePage}
          onNavigate={navigateToPage}
          provenance={provenance}
          selection={selection}
          backendAsteroidId={backendAsteroidId}
          backendAsteroidName={selectedBackendDetails?.name ?? null}
          onClearSelection={handleClearSelection}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          backendStatus={backendStatus}
        />

        <div className="stitch-content flex min-w-0 flex-1 flex-col">
          <MobileTopBar
            activePageLabel={activeNavLabel}
            onOpenMenu={() => setMobileOpen(true)}
            selection={selection}
          />

          <main className="stitch-main w-full min-w-0 flex-1 px-4 py-4 sm:px-5 lg:px-5 lg:py-5">
            {renderPage()}
          </main>
        </div>
      </div>
      <footer className="stitch-footer">
        <span>© 2026 ASTRION ASTROPHYSICAL INTELLIGENCE ARCHIVE // RESEARCH PROTOTYPE</span>
        <span><b>SYS_NODE: ALPHA-7</b> <strong>STATUS: NOMINAL</strong></span>
      </footer>
    </div>
  );
}

export default App;
